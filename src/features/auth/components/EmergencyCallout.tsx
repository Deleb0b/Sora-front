/**
 * Salida de emergencia en las pantallas sin sesión: si alguien está en peligro y no puede
 * entrar, no debe quedarse sin opciones. Llamar al 911 no necesita cuenta ni internet.
 */
export function EmergencyCallout() {
  return (
    <p className="auth-emergency">
      ¿Estás en peligro ahora? <a href="tel:911">Llama al 911</a>.
    </p>
  );
}
