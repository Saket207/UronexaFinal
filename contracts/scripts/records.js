// Prints every record of the first test account.
const hre = require("hardhat");

const ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

async function main() {
  const ledger = await hre.ethers.getContractAt("UronexaLedger", ADDRESS);
  const [owner] = await hre.ethers.getSigners();
  const records = await ledger.getHistory(owner.address);
  console.log(`${records.length} records for ${owner.address}`);
  for (const r of records) {
    console.log(`${new Date(Number(r.timestamp) * 1000).toLocaleString()}  score ${Number(r.riskScore) / 100}  ${r.fingerprint}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
