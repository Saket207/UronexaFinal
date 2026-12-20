const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("UronexaLedger", () => {
  const print = "sha256:" + "a".repeat(64);

  it("keeps the score, the fingerprint and the time", async () => {
    const [me] = await ethers.getSigners();
    const ledger = await ethers.deployContract("UronexaLedger");
    await expect(ledger.mintRecord(2000, print)).to.emit(ledger, "RecordMinted");
    const [record] = await ledger.getHistory(me.address);
    expect(record.riskScore).to.equal(2000);
    expect(record.fingerprint).to.equal(print);
    expect(record.timestamp).to.be.greaterThan(0);
  });

  it("adds new records after the old ones and keeps people apart", async () => {
    const [me, other] = await ethers.getSigners();
    const ledger = await ethers.deployContract("UronexaLedger");
    await ledger.mintRecord(0, print);
    await ledger.mintRecord(9500, print);
    expect((await ledger.getHistory(me.address)).map((r) => Number(r.riskScore))).to.deep.equal([0, 9500]);
    expect(await ledger.getHistory(other.address)).to.have.length(0);
  });
});
