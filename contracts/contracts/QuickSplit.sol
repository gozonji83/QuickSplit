// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract QuickSplit {
    struct Split {
        address sender;
        address[] recipients;
        uint256 totalAmount;
        uint256 perPerson;
        string note;
        uint256 createdAt;
    }

    Split[] public splits;
    mapping(address => uint256[]) private mySplits;

    function split(address[] calldata recipients, string calldata note) external payable returns (uint256) {
        require(recipients.length >= 2 && recipients.length <= 20, "2-20 recipients");
        require(msg.value > 0, "Amount required");
        uint256 perPerson = msg.value / recipients.length;
        require(perPerson > 0, "Too small");
        uint256 id = splits.length;
        splits.push(Split(msg.sender, recipients, msg.value, perPerson, note, block.timestamp));
        mySplits[msg.sender].push(id);
        for (uint256 i = 0; i < recipients.length; i++) {
            payable(recipients[i]).transfer(perPerson);
        }
        uint256 dust = msg.value - perPerson * recipients.length;
        if (dust > 0) payable(msg.sender).transfer(dust);
        return id;
    }

    function getSplit(uint256 id) external view returns (Split memory) { return splits[id]; }
    function getMySplits() external view returns (uint256[] memory) { return mySplits[msg.sender]; }
    function totalSplits() external view returns (uint256) { return splits.length; }
}
