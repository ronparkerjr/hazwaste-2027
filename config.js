// Where quote requests are delivered. The form sends a normal multipart POST to this address:
// every item, every SDS sheet and every photo. While it is empty, the form tells the visitor
// that nothing was sent instead of pretending.
window.QUOTE = { endpoint: '', maxMB: 20 };
