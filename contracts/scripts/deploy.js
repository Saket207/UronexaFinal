// Puts the contract on the local network. The website expects the first address of a fresh network.
const hre = require("hardhat");

async function main() {
  const ledger = await hre.ethers.deployContract("UronexaLedger");
  await ledger.waitForDeployment();
  console.log("UronexaLedger is at", await ledger.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
