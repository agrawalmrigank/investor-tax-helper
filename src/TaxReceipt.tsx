export function TaxReceipt() {
  return (
    <div className="printer">
      <div className="receipt">
        <strong>Tax receipt (example)</strong>
        <p><span>Profit from shares</span><span>€2,161.87</span></p>
        <p><span>Tax for the year</span><span>€329.59</span></p>
        <p><span>Tax already taken</span><span>€543.32</span></p>
        <p className="total"><span>You get back</span><span>€213.73</span></p>
      </div>
    </div>
  )
}