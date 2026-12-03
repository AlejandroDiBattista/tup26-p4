// TUP 2026 - Programación IV
// Condiciones: 1 → Libre | 2 → Regular | 3 → Promoción TP | 4 → Ap. Directa
const alumnos = [
    { legajo: 50793, condicion: 1, nota:  0, comision: 3, nombre: "Peralta, Lucas", telefono: "(381)666-3064", github: "LucasPeraltaa", asistencia: 9, p1: null, p2: null, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 52133, condicion: 2, nota:  0, comision: 1, nombre: "Sosa Villagra, José Lautaro", telefono: "(2966)30-9620", github: "HerrDoc132", asistencia: 29, p1: 6.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 54273, condicion: 4, nota:  9, comision: 1, nombre: "Menéndez, Valentín José", telefono: "(381)219-9034", github: "valenomg21", asistencia: 31, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 54652, condicion: 2, nota:  0, comision: 1, nombre: "Cabrera, Fernando Sebastián", telefono: "(381)524-8576", github: "SebastianCabrera1902", asistencia: 30, p1: 7.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 54865, condicion: 4, nota: 10, comision: 1, nombre: "Cequi, Sofía", telefono: "(381)467-0231", github: "sofceq", asistencia: 29, p1: 10.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 55546, condicion: 2, nota:  0, comision: 1, nombre: "Thomás, Santiago", telefono: "(381)616-4736", github: "Santhomas1", asistencia: 27, p1: 8.0, p2: 10.0, practicos: "⚫️🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 55656, condicion: 2, nota:  0, comision: 1, nombre: "Lombardo Ríos, Benjamín", telefono: "(381)597-1973", github: "LomBenja726", asistencia: 37, p1: 9.0, p2: 6.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 55956, condicion: 2, nota:  0, comision: 3, nombre: "Blanca, Leandro Ezequiel", telefono: "(381)627-6191", github: "leandroblanca", asistencia: 29, p1: 8.5, p2: 10.0, practicos: "⚫️⚫️⚫️🟢", condicionFinal: "Regular" },
    { legajo: 58755, condicion: 4, nota: 10, comision: 1, nombre: "Cuéllar, Elías Eduardo", telefono: "(381)443-6425", github: "Elias-E-Cuellar", asistencia: 35, p1: 9.5, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61024, condicion: 2, nota:  0, comision: 1, nombre: "Palacios, Francisco Miguel", telefono: "(381)539-0011", github: "franciscook", asistencia: 32, p1: 7.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 61077, condicion: 4, nota: 10, comision: 1, nombre: "Vittar, Jazmín", telefono: "(381)595-9009", github: "jaz-vittar", asistencia: 37, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61087, condicion: 2, nota:  0, comision: 1, nombre: "Pérez, Joaquín", telefono: "(381)520-8689", github: "Joaquin-I9", asistencia: 34, p1: 10.0, p2: 6.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 61124, condicion: 4, nota:  9, comision: 1, nombre: "Medina Rodríguez, José Agustín", telefono: "(381)530-3077", github: "agustinmed13", asistencia: 33, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61175, condicion: 4, nota:  9, comision: 1, nombre: "Risso, Aaron Ezequiel", telefono: "(11)2592-7752", github: "Inovax-cito", asistencia: 25, p1: 8.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61246, condicion: 2, nota:  0, comision: 3, nombre: "Palacios, Mateo", telefono: "(381)522-3848", github: "mateopalacios14", asistencia: 30, p1: 8.0, p2: 10.0, practicos: "🟢🟢⚫️⚫️", condicionFinal: "Regular" },
    { legajo: 61324, condicion: 4, nota: 10, comision: 1, nombre: "Ruiz, Pablo Emanuel", telefono: "(381)510-6031", github: "PbloRuiz", asistencia: 22, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61343, condicion: 4, nota: 10, comision: 1, nombre: "Gómez Asat, Tomás", telefono: "(381)324-1333", github: "totogomezasat-svg", asistencia: 36, p1: 10.0, p2: 10.0, practicos: "🔴🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61441, condicion: 1, nota:  0, comision: 3, nombre: "Carrizo, Gonzalo 👀", telefono: "(381)513-4195", github: "gonssa9-dev", asistencia: 19, p1: 9.0, p2: 10.0, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 61540, condicion: 2, nota:  0, comision: 1, nombre: "García Mc Guiness, Gonzalo", telefono: "(381)606-4655", github: "Gonz4McGuiness", asistencia: 25, p1: 10.0, p2: 6.0, practicos: "🟢🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 61543, condicion: 2, nota:  0, comision: 1, nombre: "Andrada, María José", telefono: "(381)597-3350", github: "MajoAndrada18", asistencia: 37, p1: 10.0, p2: 6.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 61595, condicion: 2, nota:  0, comision: 3, nombre: "González Patti, Valentín", telefono: "(381)655-9195", github: "ValentinPatti", asistencia: 31, p1: 10.0, p2: 10.0, practicos: "🟡🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 61673, condicion: 2, nota:  0, comision: 1, nombre: "Delgado, Augusto Emanuel", telefono: "(381)575-3214", github: "EmanuelDel", asistencia: 28, p1: 8.0, p2: 6.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 61732, condicion: 2, nota:  0, comision: 1, nombre: "Paz, Mikael", telefono: "(381)542-2918", github: "MikaelPaz12", asistencia: 29, p1: 9.0, p2: 6.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 61744, condicion: 2, nota:  0, comision: 3, nombre: "Díaz Rossini, Juan José", telefono: "(381)301-6487", github: "JJDiazR", asistencia: 35, p1: 2.0, p2: 10.0, practicos: "🟡🟢⚫️⚫️", condicionFinal: "Regular" },
    { legajo: 61851, condicion: 4, nota:  9, comision: 1, nombre: "Gaiser, Lorenzo", telefono: "(381)465-8983", github: "Lorenz890", asistencia: 35, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 61984, condicion: 1, nota:  0, comision: 3, nombre: "Álvarez, Martín", telefono: "(381)366-2381", github: "martinalvarez0192-gif", asistencia: 34, p1: 8.5, p2: null, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 62088, condicion: 2, nota:  0, comision: 1, nombre: "Rojas Sosa, Álvaro Tomás", telefono: "(381)569-1218", github: "AlvaroRjas", asistencia: 28, p1: 8.0, p2: 6.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 62523, condicion: 4, nota: 10, comision: 1, nombre: "Ledesma, Cristian Germán", telefono: "(381)339-2464", github: "cristian767-bit", asistencia: 34, p1: 10.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63119, condicion: 2, nota:  0, comision: 3, nombre: "Montes, Luis Esteban", telefono: "(381)627-2294", github: "LCanopee", asistencia: 33, p1: 10.0, p2: 10.0, practicos: "🔴🟢⚫️🟢", condicionFinal: "Regular" },
    { legajo: 63137, condicion: 4, nota: 10, comision: 1, nombre: "Díaz, José Simón", telefono: "(381)617-9958", github: "JoseSimonDiaz", asistencia: 29, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63139, condicion: 4, nota: 10, comision: 3, nombre: "Torres, Axel", telefono: "(381)359-7415", github: "axeltorres1104", asistencia: 32, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63140, condicion: 4, nota: 10, comision: 3, nombre: "Manca, Mariano", telefono: "(381)549-7187", github: "angelmarianomanca-blip", asistencia: 26, p1: 9.5, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63142, condicion: 4, nota: 10, comision: 1, nombre: "Galarze Albornoz, Alejandro Gabriel", telefono: "(381)346-5628", github: "AleGalarze21", asistencia: 37, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63143, condicion: 2, nota:  0, comision: 1, nombre: "Collante, Pablo Augusto", telefono: "(381)550-7067", github: "PabloCollante", asistencia: 32, p1: 9.5, p2: 6.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 63146, condicion: 4, nota:  9, comision: 1, nombre: "Ibañez, Lucas Gabriel", telefono: "(381)201-8090", github: "LucasIbanez13", asistencia: 38, p1: 8.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63171, condicion: 2, nota:  0, comision: 3, nombre: "Chocobar, Morena Agustina 👀", telefono: "(381)697-0888", github: "agustina-chocobar", asistencia: 31, p1: 9.5, p2: 10.0, practicos: "⚫️🟢⚫️⚫️", condicionFinal: "Regular" },
    { legajo: 63195, condicion: 4, nota: 10, comision: 3, nombre: "Sustaita Fuentes, Federico", telefono: "(381)524-0309", github: "FedeSustaita", asistencia: 35, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63197, condicion: 4, nota: 10, comision: 3, nombre: "Uehara Martorell, Ramiro", telefono: "(381)650-5653", github: "ramirouehara", asistencia: 35, p1: 9.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63198, condicion: 4, nota: 10, comision: 3, nombre: "Parras, Mateo", telefono: "(381)646-3031", github: "MateoParras17", asistencia: 38, p1: 9.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63200, condicion: 2, nota:  0, comision: 3, nombre: "Rojas, Gael Mauricio", telefono: "(381)510-8033", github: "rojasmauricio43c1-collab", asistencia: 34, p1: 9.0, p2: 10.0, practicos: "🟡⚫️🟢🟢", condicionFinal: "Regular" },
    { legajo: 63204, condicion: 4, nota: 10, comision: 3, nombre: "García Núñez, Germán Ariel", telefono: "(381)222-1275", github: "GerGarciia", asistencia: 37, p1: 9.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63209, condicion: 1, nota:  0, comision: 1, nombre: "Valdez del Pino, Valentín 👀", telefono: "(381)253-9306", github: "valentindp110-tech", asistencia: 35, p1: 3.0, p2: 10.0, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63232, condicion: 2, nota:  0, comision: 1, nombre: "Roldán, Enzo Joaquín", telefono: "(381)565-4292", github: "Roldanebzo", asistencia: 21, p1: 2.0, p2: 4.0, practicos: "🔴🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 63243, condicion: 2, nota:  0, comision: 1, nombre: "Civili de la Vega, Lisandro", telefono: "(381)617-4315", github: "lisandroCivili", asistencia: 25, p1: 10.0, p2: null, practicos: "🟢🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 63259, condicion: 4, nota: 10, comision: 1, nombre: "Delgado Ojeda, Francisco Agustín", telefono: "(381)692-5554", github: "delgadocorp-ctrl", asistencia: 31, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63284, condicion: 4, nota: 10, comision: 1, nombre: "Molina Basso, Matías Francisco", telefono: "(381)302-5613", github: "matiasmol21", asistencia: 30, p1: 9.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63286, condicion: 4, nota:  9, comision: 1, nombre: "Murillo, Facundo Maximiliano", telefono: "(381)561-3292", github: "facumurillo", asistencia: 28, p1: 8.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63292, condicion: 4, nota: 10, comision: 1, nombre: "Peralta, María Victoria", telefono: "(381)660-3224", github: "peraltavictoria", asistencia: 37, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63307, condicion: 2, nota:  0, comision: 1, nombre: "Román, Santiago Francisco", telefono: "(381)691-5131", github: "romansanti", asistencia: 33, p1: 10.0, p2: 4.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 63310, condicion: 2, nota:  0, comision: 1, nombre: "Carobbio Bestani, Leonidas Tiziano", telefono: "(381)566-5305", github: "tiziano-design", asistencia: 33, p1: 10.0, p2: 4.0, practicos: "🟢🟢⚫️🟢", condicionFinal: "Regular" },
    { legajo: 63321, condicion: 4, nota:  9, comision: 3, nombre: "Zottola Caram, Ignacio", telefono: "(381)622-4165", github: "VesselVI", asistencia: 30, p1: 8.5, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63322, condicion: 1, nota:  0, comision: 3, nombre: "Veliz Herrera, Mayra Candela", telefono: "(381)627-8950", github: "mayherrera25", asistencia: 19, p1: null, p2: null, practicos: "🟡🟢⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63324, condicion: 4, nota: 10, comision: 3, nombre: "Cedrón, Agustina Julieta", telefono: "(383)847-1519", github: "Agustina-Cedron", asistencia: 40, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63326, condicion: 4, nota: 10, comision: 3, nombre: "Carrizo Silva, Yaqueline Ailen", telefono: "(381)345-1427", github: "Incrost", asistencia: 37, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63352, condicion: 4, nota: 10, comision: 3, nombre: "Cordero, Leonel Rodrigo", telefono: "(381)685-3609", github: "LeonelRC23", asistencia: 37, p1: 9.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63355, condicion: 2, nota:  0, comision: 1, nombre: "Vargas Mopty, Jazmín", telefono: "(381)241-1000", github: "JazMoptyLPM", asistencia: 26, p1: 9.5, p2: 10.0, practicos: "🟡🟢⚫️🟢", condicionFinal: "Regular" },
    { legajo: 63357, condicion: 4, nota: 10, comision: 1, nombre: "Konevky, David", telefono: "(381)616-0573", github: "dakoderdev", asistencia: 38, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63358, condicion: 2, nota:  0, comision: 3, nombre: "Argañaráz, Leonardo", telefono: "(381)362-5286", github: "leoo2110", asistencia: 26, p1: 8.0, p2: 6.0, practicos: "🟢🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 63361, condicion: 4, nota: 10, comision: 1, nombre: "Pastrana, Lucila Hainen", telefono: "(381)236-9376", github: "lucilapastranaok-hue", asistencia: 31, p1: 9.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63392, condicion: 4, nota:  9, comision: 1, nombre: "Andina, Juan Ignacio", telefono: "(381)688-1813", github: "juanandina-san", asistencia: 35, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63403, condicion: 4, nota:  9, comision: 1, nombre: "Ruiz, Marcos Benjamín", telefono: "(381)516-8050", github: "ruizbenjamin1", asistencia: 33, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63404, condicion: 4, nota: 10, comision: 1, nombre: "Echavarría Pacios, Facundo", telefono: "(381)303-5352", github: "FacundoEchavarria", asistencia: 31, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63407, condicion: 1, nota:  0, comision: 1, nombre: "Chirieleison Bonkosky, Rocco", telefono: "(381)480-3869", github: "roccoch", asistencia: 8, p1: null, p2: null, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63408, condicion: 4, nota: 10, comision: 1, nombre: "Medina Oliva, Hernán Matías", telefono: "(381)580-4566", github: "HernanDev11", asistencia: 31, p1: 10.0, p2: 10.0, practicos: "🔴🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63409, condicion: 2, nota:  0, comision: 1, nombre: "Acosta, Ulices Mateo", telefono: "(381)236-4228", github: "AcostaUlices", asistencia: 37, p1: 8.0, p2: 10.0, practicos: "🟢🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 63426, condicion: 2, nota:  0, comision: 1, nombre: "Osores, Matías", telefono: "(381)467-5336", github: "Codebymatias", asistencia: 22, p1: 10.0, p2: null, practicos: "🟢🟢⚫️⚫️", condicionFinal: "Regular" },
    { legajo: 63428, condicion: 2, nota:  0, comision: 1, nombre: "Albornoz, Tomás Emilio", telefono: "(381)548-4231", github: "Tithomas-win7", asistencia: 26, p1: 7.5, p2: null, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 63434, condicion: 1, nota:  0, comision: 3, nombre: "Martín, Francisco Augusto", telefono: "(381)414-1903", github: "ffranmartin", asistencia: 19, p1: null, p2: null, practicos: "🟢🟢⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63448, condicion: 4, nota: 10, comision: 1, nombre: "López Avila, Eduardo Benjamín", telefono: "(381)575-3666", github: "benlopez00", asistencia: 33, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63455, condicion: 2, nota:  0, comision: 3, nombre: "Aráoz, Marianela", telefono: "(381)510-7532", github: "mararaoz260", asistencia: 30, p1: 9.0, p2: 10.0, practicos: "🟡🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 63459, condicion: 1, nota:  0, comision: 3, nombre: "Méndez, Carlos Samuel", telefono: "(386)551-7042", github: "bboymendez53-cmyk", asistencia: 22, p1: 8.0, p2: null, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63581, condicion: 1, nota:  0, comision: 1, nombre: "Ríos, Tomás Enrique", telefono: "(381)300-0390", github: "tomasrios001", asistencia: 17, p1: null, p2: null, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
    { legajo: 63586, condicion: 4, nota: 10, comision: 3, nombre: "Flores, Pablo Ignacio", telefono: "(381)593-0288", github: "IgnacioFlo", asistencia: 32, p1: 9.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63624, condicion: 4, nota:  9, comision: 3, nombre: "Andrada Romero, Lourdes Micaela", telefono: "(381)545-8520", github: "lourAndrada707", asistencia: 30, p1: 8.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63627, condicion: 2, nota:  0, comision: 3, nombre: "Caro, Marcos Daniel", telefono: "(381)675-5253", github: "marcos-d-c", asistencia: 34, p1: 9.5, p2: 10.0, practicos: "🟡🟢🟢⚫️", condicionFinal: "Regular" },
    { legajo: 63630, condicion: 4, nota: 10, comision: 1, nombre: "González, Pablo Hernán", telefono: "(381)534-7683", github: "hernangoonzalez1", asistencia: 32, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 63633, condicion: 2, nota:  0, comision: 1, nombre: "Barroca, Nahuel", telefono: "(381)522-9389", github: "nacopa999", asistencia: 27, p1: 10.0, p2: 4.0, practicos: "🔴🟢⚫️🟢", condicionFinal: "Regular" },
    { legajo: 63660, condicion: 2, nota:  0, comision: 1, nombre: "Gordillo, Oriana Daniela", telefono: "(381)342-7785", github: "Gordillo-spec", asistencia: 30, p1: 6.0, p2: 10.0, practicos: "🟡🟢🟢🟢", condicionFinal: "Regular" },
    { legajo: 63717, condicion: 4, nota: 10, comision: 3, nombre: "González, Octavio", telefono: "(381)604-1868", github: "Owning01", asistencia: 32, p1: 10.0, p2: 10.0, practicos: "🟢🟢🟢🟢", condicionFinal: "Promocionado" },
    { legajo: 64052, condicion: 1, nota:  0, comision: 1, nombre: "Romano, Máximo Isaías", telefono: "(381)401-1798", github: "maxiro447-netizen", asistencia: 28, p1: 3.5, p2: 6.0, practicos: "⚫️⚫️⚫️⚫️", condicionFinal: "Libre" },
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