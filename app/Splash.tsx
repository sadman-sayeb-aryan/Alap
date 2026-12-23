// Opening animation. CSS only, so it plays at once and always clears itself.
export default function Splash() {
  return <div className="splash" aria-hidden>
    <div className="splash-stage">
      <span className="splash-say left"><i /><i /><i /></span>
      <span className="splash-say right"><i /><i /><i /></span>
      <img src="/Alap/icon-512.png" alt="" />
    </div>
    <b>{"আলাপ".normalize()}</b>
    <small>Good talk starts here.</small>
  </div>;
}
