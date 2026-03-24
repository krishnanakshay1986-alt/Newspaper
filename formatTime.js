function getUnixTimestamp() {
    return Math.floor(Date.now() / 1000);
}

module.exports = { getUnixTimestamp };
