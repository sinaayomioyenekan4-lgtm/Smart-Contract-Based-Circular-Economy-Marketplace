import { describe, it, expect, beforeEach } from "vitest";
import { buffCV, stringUtf8CV, uintCV, optionalCV, principalCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_HASH = 102;
const ERR_INVALID_MATERIAL = 108;
const ERR_INVALID_QUANTITY = 110;
const ERR_INVALID_STATUS = 111;
const ERR_ITEM_ALREADY_EXISTS = 106;
const ERR_ITEM_NOT_FOUND = 107;
const ERR_INVALID_DESCRIPTION = 119;
const ERR_INVALID_CONDITION = 125;
const ERR_INVALID_ORIGIN = 126;
const ERR_INVALID_EVENT_TYPE = 103;
const ERR_MAX_EVENTS_EXCEEDED = 118;
const ERR_INVALID_LOCATION = 109;

interface Item {
  initialHash: Uint8Array;
  material: string;
  quantity: number;
  status: string;
  owner: string;
  timestamp: number;
  description: string;
  certification: Uint8Array | null;
  expiry: number | null;
  weight: number | null;
  volume: number | null;
  dimensions: string | null;
  condition: string;
  origin: string;
}

interface Event {
  eventType: string;
  timestamp: number;
  actor: string;
  details: string;
  hash: Uint8Array;
  location: string;
  recycler: string | null;
  processor: string | null;
  buyer: string | null;
  seller: string | null;
  destination: string | null;
  transport: string | null;
  inspection: Uint8Array | null;
  audit: Uint8Array | null;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class ProvenanceTrackerMock {
  state: {
    nextItemId: number;
    maxEventsPerItem: number;
    authorityContract: string | null;
    items: Map<number, Item>;
    events: Map<string, Event>;
    itemEventCount: Map<number, number>;
    itemOwners: Map<number, string>;
  } = {
    nextItemId: 0,
    maxEventsPerItem: 100,
    authorityContract: null,
    items: new Map(),
    events: new Map(),
    itemEventCount: new Map(),
    itemOwners: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextItemId: 0,
      maxEventsPerItem: 100,
      authorityContract: null,
      items: new Map(),
      events: new Map(),
      itemEventCount: new Map(),
      itemOwners: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (this.state.authorityContract !== null) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  registerItem(
    initialHash: Uint8Array,
    material: string,
    quantity: number,
    status: string,
    description: string,
    certification: Uint8Array | null,
    expiry: number | null,
    weight: number | null,
    volume: number | null,
    dimensions: string | null,
    condition: string,
    origin: string
  ): Result<number> {
    if (initialHash.length !== 32) return { ok: false, value: ERR_INVALID_HASH };
    if (!material || material.length > 50) return { ok: false, value: ERR_INVALID_MATERIAL };
    if (quantity <= 0) return { ok: false, value: ERR_INVALID_QUANTITY };
    if (!["collected", "processed", "sold", "recycled"].includes(status)) return { ok: false, value: ERR_INVALID_STATUS };
    if (description.length > 200) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (condition.length > 20) return { ok: false, value: ERR_INVALID_CONDITION };
    if (origin.length > 100) return { ok: false, value: ERR_INVALID_ORIGIN };
    const id = this.state.nextItemId;
    if (this.state.items.has(id)) return { ok: false, value: ERR_ITEM_ALREADY_EXISTS };
    const item: Item = {
      initialHash,
      material,
      quantity,
      status,
      owner: this.caller,
      timestamp: this.blockHeight,
      description,
      certification,
      expiry,
      weight,
      volume,
      dimensions,
      condition,
      origin,
    };
    this.state.items.set(id, item);
    this.state.itemOwners.set(id, this.caller);
    this.state.itemEventCount.set(id, 0);
    this.state.nextItemId++;
    return { ok: true, value: id };
  }

  appendEvent(
    itemId: number,
    eventType: string,
    details: string,
    hash: Uint8Array,
    location: string,
    recycler: string | null,
    processor: string | null,
    buyer: string | null,
    seller: string | null,
    destination: string | null,
    transport: string | null,
    inspection: Uint8Array | null,
    audit: Uint8Array | null
  ): Result<number> {
    const item = this.state.items.get(itemId);
    if (!item) return { ok: false, value: ERR_ITEM_NOT_FOUND };
    if (item.owner !== this.caller) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!["collection", "processing", "transfer", "sale", "verification"].includes(eventType)) return { ok: false, value: ERR_INVALID_EVENT_TYPE };
    if (details.length > 200) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (hash.length !== 32) return { ok: false, value: ERR_INVALID_HASH };
    if (location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    const eventCount = this.state.itemEventCount.get(itemId) || 0;
    if (eventCount >= this.state.maxEventsPerItem) return { ok: false, value: ERR_MAX_EVENTS_EXCEEDED };
    const eventKey = `${itemId}-${eventCount}`;
    const event: Event = {
      eventType,
      timestamp: this.blockHeight,
      actor: this.caller,
      details,
      hash,
      location,
      recycler,
      processor,
      buyer,
      seller,
      destination,
      transport,
      inspection,
      audit,
    };
    this.state.events.set(eventKey, event);
    this.state.itemEventCount.set(itemId, eventCount + 1);
    if (eventType === "transfer" && buyer) {
      this.state.itemOwners.set(itemId, buyer);
      item.owner = buyer;
    }
    return { ok: true, value: eventCount };
  }

  getItem(id: number): Item | null {
    return this.state.items.get(id) || null;
  }

  getEvent(itemId: number, eventIndex: number): Event | null {
    const key = `${itemId}-${eventIndex}`;
    return this.state.events.get(key) || null;
  }

  getEventCount(id: number): number {
    return this.state.itemEventCount.get(id) || 0;
  }

  getOwner(id: number): string | null {
    return this.state.itemOwners.get(id) || null;
  }

  verifyProvenance(itemId: number): Result<{ initialHash: Uint8Array; owner: string; timestamp: number }> {
    const item = this.state.items.get(itemId);
    if (!item) return { ok: false, value: ERR_ITEM_NOT_FOUND };
    return { ok: true, value: { initialHash: item.initialHash, owner: item.owner, timestamp: item.timestamp } };
  }
}

describe("ProvenanceTracker", () => {
  let contract: ProvenanceTrackerMock;

  beforeEach(() => {
    contract = new ProvenanceTrackerMock();
    contract.reset();
  });

  it("registers an item successfully", () => {
    const hash = new Uint8Array(32).fill(1);
    const result = contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const item = contract.getItem(0);
    expect(item?.material).toBe("plastic");
    expect(item?.quantity).toBe(100);
    expect(item?.status).toBe("collected");
    expect(item?.owner).toBe("ST1TEST");
  });

  it("rejects invalid hash", () => {
    const hash = new Uint8Array(31).fill(1);
    const result = contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });

  it("appends an event successfully", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    const eventHash = new Uint8Array(32).fill(2);
    const result = contract.appendEvent(
      0,
      "processing",
      "Processed into pellets",
      eventHash,
      "PlantB",
      null,
      "ST2PROC",
      null,
      null,
      null,
      null,
      null,
      null
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const event = contract.getEvent(0, 0);
    expect(event?.eventType).toBe("processing");
    expect(event?.details).toBe("Processed into pellets");
    expect(event?.processor).toBe("ST2PROC");
  });

  it("handles transfer event and updates owner", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    const eventHash = new Uint8Array(32).fill(3);
    contract.appendEvent(
      0,
      "transfer",
      "Transferred to buyer",
      eventHash,
      "WarehouseC",
      null,
      null,
      "ST3BUYER",
      "ST1TEST",
      "DestinationD",
      "Truck",
      null,
      null
    );
    const owner = contract.getOwner(0);
    expect(owner).toBe("ST3BUYER");
    const item = contract.getItem(0);
    expect(item?.owner).toBe("ST3BUYER");
  });

  it("rejects append event by non-owner", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    contract.caller = "ST4FAKE";
    const eventHash = new Uint8Array(32).fill(2);
    const result = contract.appendEvent(
      0,
      "processing",
      "Processed into pellets",
      eventHash,
      "PlantB",
      null,
      "ST2PROC",
      null,
      null,
      null,
      null,
      null,
      null
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects append event with invalid type", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    const eventHash = new Uint8Array(32).fill(2);
    const result = contract.appendEvent(
      0,
      "invalid",
      "Details",
      eventHash,
      "Location",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_EVENT_TYPE);
  });

  it("verifies provenance successfully", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    const result = contract.verifyProvenance(0);
    expect(result.ok).toBe(true);
    expect(result.value.initialHash).toEqual(hash);
    expect(result.value.owner).toBe("ST1TEST");
    expect(result.value.timestamp).toBe(0);
  });

  it("rejects verification for non-existent item", () => {
    const result = contract.verifyProvenance(99);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ITEM_NOT_FOUND);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects setting authority contract twice", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setAuthorityContract("ST3ANOTHER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects max events exceeded", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    contract.state.maxEventsPerItem = 1;
    const eventHash = new Uint8Array(32).fill(2);
    contract.appendEvent(
      0,
      "processing",
      "Details",
      eventHash,
      "Location",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    );
    const result = contract.appendEvent(
      0,
      "sale",
      "Sold",
      eventHash,
      "Store",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_EVENTS_EXCEEDED);
  });

  it("gets event count correctly", () => {
    const hash = new Uint8Array(32).fill(1);
    contract.registerItem(
      hash,
      "plastic",
      100,
      "collected",
      "Bottles",
      null,
      null,
      null,
      null,
      null,
      "good",
      "FactoryA"
    );
    const eventHash = new Uint8Array(32).fill(2);
    contract.appendEvent(
      0,
      "processing",
      "Details",
      eventHash,
      "Location",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    );
    const count = contract.getEventCount(0);
    expect(count).toBe(1);
  });
});