/**
 * PAR-2.L8 · Gancho de prueba: «se niega antes de conectar», sin red.
 *
 * Se carga con `node --require`. Cualquier intento de resolver un nombre o de abrir un socket TCP
 * que no sea a esta máquina escribe `INTENTO DE RED` y aborta el proceso con la salida 99, sin
 * llegar a hacerlo. Así una guarda que falle no puede tocar una base real, ni siquiera de camino
 * a un host `.invalid`.
 */
const net = require('node:net');
const dns = require('node:dns');

const LOCALES = new Set(['localhost', '127.0.0.1', '::1']);

function abortar(que, quien) {
  process.stderr.write(`>>> INTENTO DE RED (${que}): ${String(quien)}\n`);
  process.exit(99);
}

const lookupOriginal = dns.lookup;
dns.lookup = function lookupGuardado(host, ...resto) {
  if (LOCALES.has(host)) return lookupOriginal.call(dns, host, ...resto);
  return abortar('dns.lookup', host);
};

const connectOriginal = net.Socket.prototype.connect;
net.Socket.prototype.connect = function connectGuardado(...args) {
  const opciones = args[0];
  const destino =
    typeof opciones === 'object' && opciones !== null ? (opciones.host ?? opciones.path ?? '') : '';
  if (destino !== '' && !LOCALES.has(destino)) return abortar('socket.connect', destino);
  return connectOriginal.apply(this, args);
};
