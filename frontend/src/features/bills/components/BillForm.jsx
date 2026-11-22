// TODO: form for posting a bill.
// Fields: biller_name, category, amount, currency, due_date, story, proof file.
// Proof upload: get a one-time URL from POST /api/bills/proof-upload-url, upload the file to it,
// then send the returned `path` as proofPath in billsApi.create(...).
export default function BillForm() {
  return <form className="bill-form">Bill form goes here.</form>;
}
