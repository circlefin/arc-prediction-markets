/**
 * Copyright 2026 Circle Internet Group, Inc.  All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/markets/route";
import { dynamicToCardData, type DynamicMarket } from "@/lib/markets";
import { writeMarkets, type StoredMarket } from "@/lib/server/markets-store";

const market: StoredMarket = {
  id: "market-1",
  address: "0x" + "11".repeat(20),
  ammAddress: "0x" + "22".repeat(20),
  title: "Will it rain tomorrow?",
  category: "Weather",
  createdAt: "2026-09-19T00:00:00.000Z",
};

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "market-registry-"));
  vi.stubEnv("MARKETS_FILE", join(dir, "markets.json"));
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

async function listMarkets(): Promise<DynamicMarket[]> {
  const response = await GET();
  expect(response.status).toBe(200);
  return response.json();
}

it("preserves the market and AMM addresses from storage through the listing API to the card", async () => {
  writeMarkets([market]);
  const markets = await listMarkets();
  expect(markets).toEqual([market]);
  expect(markets.map(dynamicToCardData)).toEqual([
    expect.objectContaining({
      id: market.id,
      title: market.title,
      category: market.category,
      address: market.address,
      ammAddress: market.ammAddress,
      isReal: true,
    }),
  ]);
});

it("reflects registry updates and clears on subsequent requests", async () => {
  writeMarkets([market]);
  expect(await listMarkets()).toEqual([market]);

  const updated = { ...market, title: "Will it snow tomorrow?" };
  writeMarkets([updated]);
  expect(await listMarkets()).toEqual([updated]);

  writeMarkets([]);
  expect(await listMarkets()).toEqual([]);
});
