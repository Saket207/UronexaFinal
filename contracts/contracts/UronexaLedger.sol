// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title Uronexa ledger
/// @notice Keeps the score and the fingerprint of a strip report. A record can't be edited or deleted.
/// @dev A blockchain is public. Never store names, photos or results here.
contract UronexaLedger {
    struct Record {
        uint256 riskScore; // 0 to 10000, which is 0.00 to 100.00 points
        string fingerprint; // "sha256:" and 64 characters
        uint256 timestamp;
    }

    mapping(address => Record[]) public patientRecords;

    event RecordMinted(address indexed patient, uint256 riskScore, string fingerprint, uint256 timestamp);

    /// @notice Adds a record to the history of the sender.
    function mintRecord(uint256 riskScore, string memory fingerprint) public {
        patientRecords[msg.sender].push(Record(riskScore, fingerprint, block.timestamp));
        emit RecordMinted(msg.sender, riskScore, fingerprint, block.timestamp);
    }

    /// @notice Returns every record of one address, the oldest first.
    function getHistory(address patient) public view returns (Record[] memory) {
        return patientRecords[patient];
    }
}
