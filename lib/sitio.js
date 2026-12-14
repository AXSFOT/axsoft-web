// Datos del sitio y de cada sistema: títulos para Google, descripciones, imágenes para compartir y preguntas frecuentes.
// Si cambiás el dominio, poné SITE_URL en el .env (sin barra al final).
const SITE_URL = (process.env.SITE_URL || 'https://www.axsfot.com.ar').replace(/\/+$/, '');
const WA_NUM = '5493834755724';

const SISTEMAS = [
  {
    slug: 'anota', partial: 'anota', theme: 'anota', color: '#5B4BFF',
    nombre: 'Anotá', corto: 'Gastos y agenda por voz',
    title: 'Anotá: tus gastos y tu agenda con la voz | Axsoft',
    desc: 'Anotá registra tus gastos, ingresos y recordatorios con solo hablar. Presupuestos, cuotas y metas de ahorro, con avisos en el celular. Probalo 7 días gratis.',
    categoria: 'FinanceApplication',
    faq: [
      ['¿Cómo se carga un gasto?', 'Tocás el micrófono y decís lo que gastaste, por ejemplo «gasté 15 mil en el súper». Anotá te muestra lo que entendió y lo guardás con un toque.'],
      ['¿También sirve como agenda?', 'Sí. Decís «el lunes a las 10 tengo turno con el médico» y te avisa en el celular antes del compromiso.'],
      ['¿Cuánto cuesta?', 'Tiene 7 días gratis, sin tarjeta. Después cuesta ${precio} por mes y lo cancelás cuando quieras.'],
      ['¿En qué celulares funciona?', 'Se instala como app desde el navegador en Android y en iPhone.']
    ]
  },
  {
    slug: 'gestion', partial: 'gestion', theme: 'gestion', color: '#1B4FD8',
    nombre: 'Axsoft Gestión', corto: 'Comercios y distribuidoras',
    title: 'Sistema de gestión con factura electrónica | Axsoft Gestión',
    desc: 'Punto de venta, stock, facturación electrónica ARCA, cuentas corrientes, presupuestos y remitos. Para kioscos, almacenes, ferreterías, polirrubros y distribuidoras, con abono mensual.',
    categoria: 'BusinessApplication',
    faq: [
      ['¿Sirve para mi rubro?', 'Sí. Lo usan kioscos, almacenes, ferreterías, polirrubros, locales de ropa, librerías y distribuidoras. Los productos se ordenan por departamentos y cada negocio tiene sus propias listas de precio.'],
      ['¿Hace factura electrónica?', 'Sí. Emite facturas A, B y C con CAE de ARCA, también de servicios.'],
      ['¿Sirve para una distribuidora?', 'Sí. Tiene listas de precio minorista, mayorista y con tarjeta, remitos, pedidos y proveedores.'],
      ['¿Puedo vender por internet?', 'Sí. La vidriera online muestra tu catálogo con carrito para que tus clientes te pidan por WhatsApp.'],
      ['¿Cómo se paga?', 'Con un abono mensual que incluye el servidor, las actualizaciones, las copias de seguridad diarias y el soporte por WhatsApp.']
    ]
  },
  {
    slug: 'agencias', partial: 'agencias', theme: 'agencias', color: '#C1121F',
    nombre: 'Axof Agencias', corto: 'Concesionarias de autos',
    title: 'Sistema para agencias de autos con catálogo | Axof Agencias',
    desc: 'Stock de autos, clientes, reservas y señas, calculadora de financiación, preformas y publicaciones para Instagram. Con catálogo público que se actualiza solo.',
    categoria: 'BusinessApplication',
    faq: [
      ['¿Qué es el catálogo público?', 'Es una web con los autos de tu agencia. Se actualiza sola cada vez que cargás, reservás o vendés un auto en el sistema.'],
      ['¿Arma publicaciones para redes?', 'Sí. Con los datos y las fotos del auto arma imágenes para Instagram y Facebook en formato post, historia o cuadrado.'],
      ['¿Calcula la financiación?', 'Sí. Calcula las cuotas con el interés que definas y arma la preforma con tu logo para mandar en PDF o como imagen.'],
      ['¿Qué es Axof Cuentas?', 'Es un sistema aparte, con su propia base de datos, para llevar las cuentas corrientes de los clientes de la agencia. Se suma a Axof Agencias cuando lo necesitás.']
    ]
  },
  {
    slug: 'cuentas', partial: 'cuentas', theme: 'agencias', color: '#14161A',
    nombre: 'Axof Cuentas', corto: 'Cuentas corrientes de agencias',
    title: 'Cuentas corrientes para agencias de autos | Axof Cuentas',
    desc: 'Llevá la cuenta corriente de cada cliente de tu agencia: órdenes de pago, recibos al instante, historial de facturación y saldos al día. Se suma a Axof Agencias.',
    categoria: 'BusinessApplication',
    faq: [
      ['¿Qué controla Axof Cuentas?', 'La cuenta corriente de cada cliente de la agencia: lo que debe, lo que pagó, las cuotas y el saldo.'],
      ['¿Emite recibos?', 'Sí. Emitís recibos y órdenes de pago al instante, y queda todo en el historial de facturación del cliente.'],
      ['¿Es parte de Axof Agencias?', 'Es un sistema aparte, con su propia base de datos, que trabaja junto con Axof Agencias.']
    ]
  },
  {
    slug: 'axofood', partial: 'axofood', theme: 'food', color: '#0E9F8E',
    nombre: 'AxoFood', corto: 'Restaurantes y mostrador',
    title: 'Sistema para restaurantes con carta QR | AxoFood',
    desc: 'Mesas y mozos o mostrador con turnos, pantalla de cocina con semáforo, carta digital con QR y caja con efectivo, tarjeta, transferencia y QR. Abono mensual.',
    categoria: 'BusinessApplication',
    faq: [
      ['¿Sirve si trabajo en mostrador?', 'Sí. Podés trabajar con mesas y mozos o en mostrador con turnos numerados y una pantalla de avisos para que el cliente sepa cuándo retirar.'],
      ['¿Cómo funciona la pantalla de cocina?', 'Los pedidos llegan solos a la cocina y cambian de color según los minutos que llevan esperando.'],
      ['¿Cómo se arma la carta QR?', 'Se arma desde tus productos. Elegís un diseño, la ves en vivo como en el celular y la podés imprimir.'],
      ['¿Qué formas de pago registra?', 'Efectivo, tarjeta, transferencia y QR.']
    ]
  }
];

const porSlug = Object.fromEntries(SISTEMAS.map(s => [s.slug, s]));

module.exports = { SITE_URL, WA_NUM, SISTEMAS, porSlug };
