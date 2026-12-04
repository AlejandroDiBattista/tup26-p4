// TUP 2026 - Programación IV
// Condiciones: 1 → Libre | 2 → Regular | 3 → Promoción TP | 4 → Ap. Directa
const alumnos = [
    { legajo: 50793, condicion: 1, nota:  0, comision: 3 },
    { legajo: 52133, condicion: 2, nota:  0, comision: 1 },
    { legajo: 54273, condicion: 4, nota:  9, comision: 1 },
    { legajo: 54652, condicion: 2, nota:  0, comision: 1 },
    { legajo: 54865, condicion: 4, nota: 10, comision: 1 },
    { legajo: 55546, condicion: 2, nota:  0, comision: 1 },
    { legajo: 55656, condicion: 2, nota:  0, comision: 1 },
    { legajo: 55956, condicion: 2, nota:  0, comision: 3 },
    { legajo: 58755, condicion: 4, nota: 10, comision: 1 },
    { legajo: 61024, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61077, condicion: 4, nota: 10, comision: 1 },
    { legajo: 61087, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61124, condicion: 4, nota:  9, comision: 1 },
    { legajo: 61175, condicion: 4, nota:  9, comision: 1 },
    { legajo: 61246, condicion: 2, nota:  0, comision: 3 },
    { legajo: 61324, condicion: 4, nota: 10, comision: 1 },
    { legajo: 61343, condicion: 4, nota: 10, comision: 1 },
    { legajo: 61441, condicion: 1, nota:  0, comision: 3 },
    { legajo: 61540, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61543, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61595, condicion: 2, nota:  0, comision: 3 },
    { legajo: 61673, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61732, condicion: 2, nota:  0, comision: 1 },
    { legajo: 61744, condicion: 2, nota:  0, comision: 3 },
    { legajo: 61851, condicion: 4, nota:  9, comision: 1 },
    { legajo: 61984, condicion: 1, nota:  0, comision: 3 },
    { legajo: 62088, condicion: 2, nota:  0, comision: 1 },
    { legajo: 62523, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63119, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63137, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63139, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63140, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63142, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63143, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63146, condicion: 4, nota:  9, comision: 1 },
    { legajo: 63171, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63195, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63197, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63198, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63200, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63204, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63209, condicion: 1, nota:  0, comision: 1 },
    { legajo: 63232, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63243, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63259, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63284, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63286, condicion: 4, nota:  9, comision: 1 },
    { legajo: 63292, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63307, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63310, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63321, condicion: 4, nota:  9, comision: 3 },
    { legajo: 63322, condicion: 1, nota:  0, comision: 3 },
    { legajo: 63324, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63326, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63352, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63355, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63357, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63358, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63361, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63392, condicion: 4, nota:  9, comision: 1 },
    { legajo: 63403, condicion: 4, nota:  9, comision: 1 },
    { legajo: 63404, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63407, condicion: 1, nota:  0, comision: 1 },
    { legajo: 63408, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63409, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63426, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63428, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63434, condicion: 1, nota:  0, comision: 3 },
    { legajo: 63448, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63455, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63459, condicion: 1, nota:  0, comision: 3 },
    { legajo: 63581, condicion: 1, nota:  0, comision: 1 },
    { legajo: 63586, condicion: 4, nota: 10, comision: 3 },
    { legajo: 63624, condicion: 4, nota:  9, comision: 3 },
    { legajo: 63627, condicion: 2, nota:  0, comision: 3 },
    { legajo: 63630, condicion: 4, nota: 10, comision: 1 },
    { legajo: 63633, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63660, condicion: 2, nota:  0, comision: 1 },
    { legajo: 63717, condicion: 4, nota: 10, comision: 3 },
    { legajo: 64052, condicion: 1, nota:  0, comision: 1 },
]

const $    = (selector, origen=document) => origen?.querySelector(selector) ?? null
const fila = legajo => $(`input[name="legajo"][value="${legajo}"]`)?.closest('tr')

const comision    = $('.tituloTabla').textContent.match(/Comisión\s*(\d+)/)[1]
const enCondicion = $('select[name="nota"]')  // Cuando esta editando la condición
const enNota      = $('input[name="nota"]')   // Cuando esta editando la nota

console.log(`=== Comisión [${comision}] | Condicion: ${enCondicion} | Notas: ${enNota} ===`)
for(const {legajo, condicion, nota} of alumnos.filter(a => a.comision == comision)){
    const destino = fila(legajo)
    if (enCondicion) {
        $('select[name="nota"]', destino).selectedIndex = condicion;
    }
    if (enNota) {
        $('input[name="nota"]', destino).value = condicion == 4 ? nota : "";
    }
}