import Arte from "./Arte.jsx";
// Camisa em duas faces: gira em 3D entre frente e costas.
export default function Giro({ p, costas, base = 0 }) {
  return (
    <div className="giro" style={{ transform: `rotateY(${base + (costas ? 180 : 0)}deg)` }}>
      <div className="giro__f"><Arte p={p} /></div>
      <div className="giro__c" aria-hidden={!costas}><Arte p={p} costas /></div>
    </div>
  );
}
