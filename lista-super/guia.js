// Lo que sabe Paltita, la guía: qué es cada artículo, cómo elegirlo y dónde conviene
// comprarlo según los precios de ODEPA. Sin pantalla, para poder probarlo con Node.
(function (root) {
  'use strict';

  const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // "limones", "limón" y "limon" quedan iguales.
  const stem = w => (w.length > 3 ? w.replace(/(es|s|e)$/, '') : w);
  const words = s => (plain(s).match(/[a-z]+/g) || []).map(stem);

  // Palabras que no cambian de qué producto se trata.
  const EXTRA = new Set(words('de del la las el los un una kg kilo kilos gr grs gramos lt litro litros unidad unidades malla bolsa bandeja docena caja paquete fresco fresca maduro madura grande chico chica nacional granel primera').concat('g', 'l'));
  const core = s => words(s).filter(w => !EXTRA.has(w));

  // [emoji, nombres separados por coma, consejo]. Si dos calzan, gana el que nombra antes el artículo.
  const TIPS = {
    fruta: 'Elígela firme, sin golpes y con buen aroma. La de temporada suele salir más barata.',
    verdura: 'Busca hojas firmes y colores vivos, sin partes blandas.',
    carne: 'Compara siempre el precio por kilo y revisa la fecha de envasado.',
    pescado: 'Que huela a mar y no a fuerte. Déjalo para el final de la compra.',
    lacteo: 'Mira la fecha: los que vencen después suelen estar al fondo.',
    despensa: 'Compara el precio por kilo o litro, no el del envase.',
    frio: 'Llévalo al final, para no cortar la cadena de frío.',
    aseo: 'Fíjate en el precio por litro o por unidad: el envase grande no siempre gana.',
  };
  const THINGS = [
    ['🥑', 'palta,aguacate', 'Si cede un poco al apretarla cerca del tallo, está lista para hoy. Dura, para unos días más.'],
    ['🍋', 'limon,lima', 'Los pesados y de piel fina traen más jugo.'],
    ['🍌', 'platano,banana', 'Con puntas verdes te duran más días.'],
    ['🍎', 'manzana', TIPS.fruta], ['🍐', 'pera', TIPS.fruta], ['🍊', 'naranja,mandarina,clementina,pomelo', 'Las más pesadas para su tamaño son las más jugosas.'],
    ['🍑', 'durazno,damasco,nectarin,ciruela', 'El aroma te dice si están a punto.'],
    ['🍓', 'frutilla,frambuesa', 'Mira la base del envase: si hay jugo, ya están pasadas.'],
    ['🫐', 'arandano', 'Que rueden sueltos en el envase y no tengan manchas de jugo.'],
    ['🍒', 'cereza,guinda', 'Con el tallo verde están recién cosechadas.'],
    ['🍇', 'uva', 'El racimo con tallo verde es el más fresco.'],
    ['🍉', 'sandia', 'Busca una mancha amarilla abajo: maduró en la mata.'], ['🍈', 'melon', 'Huele la base: si es dulce, está a punto.'],
    ['🥝', 'kiwi', TIPS.fruta], ['🥭', 'mango,papaya', 'Que ceda apenas al apretarlo.'], ['🍍', 'pina,anana', 'Huele la base: si es dulce, está a punto.'],
    ['🍅', 'tomate', 'Guárdalo fuera del refrigerador para que no pierda sabor.'],
    ['🥔', 'papa', 'Evita las verdes o con brotes. Guárdalas en un lugar oscuro.'], ['🍠', 'camote,betarraga', TIPS.verdura],
    ['🧅', 'cebolla,cebollin', 'Firme, seca y sin brotes dura semanas.'], ['🧄', 'ajo', 'Que esté duro y sin brotes.'],
    ['🥕', 'zanahoria', 'Firme y lisa. Si se dobla, ya perdió agua.'],
    ['🥬', 'lechuga,repollo,acelga,espinaca,apio,rucula,kale', 'Hojas firmes y tallo claro, sin bordes oscuros.'],
    ['🥦', 'brocoli,coliflor', 'Cabeza apretada y pareja, sin puntos amarillos.'],
    ['🌽', 'choclo,maiz', 'Aprieta un grano: si suelta leche, está tierno.'], ['🫑', 'pimiento,pimenton,morron', 'Piel tensa y brillante.'],
    ['🥒', 'pepino,zapallo italiano', 'Los medianos y firmes tienen menos semillas.'], ['🎃', 'zapallo', 'Un trozo de color intenso es más dulce.'],
    ['🫛', 'poroto verde,arveja,haba,esparrago,poroto granado', TIPS.verdura], ['🍆', 'berenjena', TIPS.verdura], ['🍄', 'champinon,hongo,seta', 'Secos y cerrados por abajo.'],
    ['🌶️', 'aji,merken', TIPS.verdura], ['🌿', 'cilantro,perejil,albahaca,oregano,menta,romero,ciboulette', 'En un vaso con agua te dura varios días más.'],
    ['🍗', 'pollo,pavo,trutro,pechuga,ala', 'Entero suele salir más barato por kilo que en presas.'],
    ['🥩', 'carne,vacuno,bistec,lomo,posta,asado,filete,huachalomo,sobrecostilla,osobuco,plateada,abastero,choclillo,asiento,ganso,punta picana,punta paleta,tapapecho,palanca,malaya,estomaguillo', TIPS.carne],
    ['🍖', 'cerdo,chuleta,costillar,cordero', TIPS.carne], ['🌭', 'vienesa,salchicha,longaniza,chorizo,prieta', TIPS.frio],
    ['🍔', 'hamburguesa', TIPS.frio], ['🥓', 'tocino,jamon,salame,cecina,mortadela', 'Al corte llevas justo lo que necesitas.'],
    ['🐟', 'pescado,salmon,merluza,reineta,congrio', TIPS.pescado], ['🥫', 'atun,jurel,conserva,lata,salsa,ketchup', TIPS.despensa],
    ['🦐', 'camaron,marisco,choritos,almeja,macha', TIPS.pescado],
    ['🥚', 'huevo', 'Abre la bandeja y revisa que no haya rotos. Compara el precio por unidad.'],
    ['🥛', 'leche,crema', TIPS.lacteo], ['🧀', 'queso,quesillo,ricotta', 'Compara por kilo: el laminado casi siempre sale más caro.'],
    ['🥣', 'yogur,yoghurt,yogurt,cereal,avena,granola', TIPS.lacteo], ['🧈', 'mantequilla,margarina', TIPS.lacteo],
    ['🍮', 'flan,jalea,postre,manjar', TIPS.lacteo], ['🍨', 'helado', TIPS.frio],
    ['🍞', 'pan molde,molde', 'Los más frescos suelen estar atrás.'], ['🥖', 'pan,marraqueta,hallulla,baguette,dobladita', 'Congela lo que no comas hoy y tuéstalo después.'],
    ['🍚', 'arroz', TIPS.despensa], ['🍝', 'fideo,tallarin,spaghetti,espagueti,pasta,noqui,lasana,raviol', TIPS.despensa],
    ['🫘', 'poroto,lenteja,garbanzo,legumbre', 'Secos rinden mucho más que en lata.'], ['🌾', 'harina,quinoa,semola,maicena,levadura', TIPS.despensa],
    ['🫒', 'aceite oliva,aceituna', 'Mira que diga extra virgen y prefiere la botella oscura.'], ['🌻', 'aceite', 'Compara por litro: muchas botellas traen 900 ml.'],
    ['🧂', 'sal,condimento,especia,pimienta,comino,mayonesa,mostaza,vinagre', TIPS.despensa], ['🍬', 'azucar,dulce,caramelo,endulzante,stevia', TIPS.despensa],
    ['🍯', 'miel,mermelada', 'Que el primer ingrediente sea la fruta, o solo miel.'], ['🍫', 'chocolate,cacao,cocoa', TIPS.despensa],
    ['🍪', 'galleta', TIPS.despensa], ['🍰', 'torta,queque,pastel,kuchen', TIPS.despensa], ['🍟', 'papas fritas,snack,ramitas,suflitos,papa frita', TIPS.despensa],
    ['🥜', 'mani,nuez,nueces,almendra,frutos secos', 'A granel suele salir más barato y llevas lo justo.'],
    ['☕', 'cafe', TIPS.despensa], ['🍵', 'te,infusion,agüita', TIPS.despensa], ['🧉', 'yerba,mate', TIPS.despensa],
    ['💧', 'agua', 'El bidón grande baja mucho el precio por litro.'], ['🥤', 'bebida,gaseosa,coca cola,cola', 'La retornable suele costar menos por litro.'],
    ['🧃', 'jugo,nectar', TIPS.despensa], ['🍺', 'cerveza', TIPS.despensa], ['🍷', 'vino,pisco,espumante', TIPS.despensa], ['🧊', 'hielo', TIPS.frio],
    ['🍕', 'pizza', TIPS.frio], ['🥟', 'empanada', TIPS.frio], ['🥗', 'ensalada', TIPS.verdura], ['🍓', 'berries', TIPS.fruta], ['🍎', 'fruta', TIPS.fruta], ['🥬', 'verdura', TIPS.verdura],
    ['🧻', 'papel,confort,toalla nova,servilleta,panuelo', 'Compara por metro, no por rollo: los rollos cambian de largo.'],
    ['🧴', 'shampoo,champu,acondicionador,crema corporal,locion,bloqueador,desodorante', TIPS.aseo], ['🧼', 'jabon', TIPS.aseo],
    ['🪥', 'pasta dental,pasta dientes,cepillo,hilo dental,dentifrico', TIPS.aseo], ['🧺', 'detergente,suavizante', 'Compara por lavado o por litro. Los concentrados rinden más.'],
    ['🧽', 'lavaloza,esponja,cloro,limpiador,desinfectante,limpiavidrio,lysoform', TIPS.aseo], ['🗑️', 'bolsa basura,basura', TIPS.aseo],
    ['👶', 'panal,toallita', 'Compara por unidad: los paquetes traen cantidades distintas.'], ['🐶', 'perro', TIPS.despensa], ['🐱', 'gato,arena', TIPS.despensa],
    ['💊', 'remedio,vitamina,paracetamol', 'Pregunta en la farmacia por el bioequivalente.'], ['🔋', 'pila,ampolleta', TIPS.aseo], ['🕯️', 'vela,fosforo', TIPS.aseo],
    ['💐', 'flor', 'Las de botones cerrados duran más.'],
  ];
  const INDEX = THINGS.flatMap(([emoji, names, tip]) => names.split(',').map(n => ({ emoji, tip, key: words(n) })));

  function info(name) {
    const w = words(name);
    let best = null;
    let score = -1;
    for (const x of INDEX) {
      const at = x.key.map(k => w.indexOf(k));
      if (!at.length || at.includes(-1)) continue;
      // Primero lo que se nombra antes; con el mismo inicio, lo más específico.
      const s = 1000 - Math.min(...at) * 10 + x.key.length;
      if (s > score) { score = s; best = x; }
    }
    return best ? { emoji: best.emoji, tip: best.tip } : { emoji: '🛍️', tip: 'Compara el precio por kilo, litro o unidad antes de elegir.' };
  }

  // Nombre corriente → nombre del producto en ODEPA, cuando no coinciden solos.
  const ODEPA = {
    'palta hass': 'Palta', arandano: 'Arándano (blue)', pepino: 'Pepino ensalada', 'zapallo camote': 'Zapallo',
    'pimiento rojo': 'Pimiento', 'pimiento verde': 'Pimiento', pimenton: 'Pimiento', 'limon amarillo': 'Limón',
    pan: 'Marraqueta', 'pan marraqueta': 'Marraqueta', 'pan batido': 'Marraqueta', hallulla: 'Hallulla corriente', 'pan hallulla': 'Hallulla corriente', 'pan integral': 'Hallulla integral',
    pollo: 'Pollo Entero', 'pechuga pollo': 'Pollo Pechuga', pechuga: 'Pollo Pechuga', 'pechuga deshuesada': 'Pollo Pechuga Deshuesada', 'filete pollo': 'Pollo Pechuga Deshuesada',
    trutro: 'Pollo Trutro Entero', 'trutro pollo': 'Pollo Trutro Entero', 'pollo trutro': 'Pollo Trutro Entero', 'trutro entero': 'Pollo Trutro Entero',
    costillar: 'Cerdo Costillar', 'costillar cerdo': 'Cerdo Costillar', 'lomo cerdo': 'Cerdo Lomo', 'pulpa cerdo': 'Cerdo Pulpa s/hueso', chuleta: 'Chuleta (centro)', 'chuleta cerdo': 'Chuleta (centro)', 'chuleta centro': 'Chuleta (centro)',
    'filete vacuno': 'Filete', estomaguillo: 'Estomaguillo (Tapabarriga)', tapabarriga: 'Estomaguillo (Tapabarriga)', posta: 'Posta Negra', picana: 'Punta picana',
    huevo: 'Huevo blanco grande (primera)', 'huevo blanco': 'Huevo blanco grande (primera)', 'huevo color': 'Huevo color grande (primera)',
    leche: 'Leche Fluida Entera', 'leche entera': 'Leche Fluida Entera', 'leche descremada': 'Leche Fluida Descremada', 'leche polvo': 'Leche en Polvo Entera',
    mantequilla: 'Mantequilla con sal', yogur: 'Yoghurt', yogurt: 'Yoghurt', 'queso gauda': 'Queso Gauda', 'queso laminado': 'Queso Gauda',
    arroz: 'Arroz grano largo delgado grado 2', 'arroz grado': 'Arroz grano largo delgado grado 2', lenteja: 'Lentejas 6 mm', garbanzo: 'Garbanzos sin piel', poroto: 'Poroto Tórtola',
    fideo: 'Spaghetti N°5', tallarin: 'Spaghetti N°5', spaghetti: 'Spaghetti N°5', espagueti: 'Spaghetti N°5', harina: 'Harina sin polvos de hornear',
    aceite: 'Aceite vegetal', 'aceite vegetal': 'Aceite vegetal', 'aceite maravilla': 'Aceite maravilla',
  };
  const keyOf = s => core(s).sort().join(' ');
  const ALIAS = new Map(Object.entries(ODEPA).map(([k, v]) => [keyOf(k), v]));

  // Precio de referencia de un artículo. Solo si su nombre completo calza:
  // "jugo de limón" no debe mostrar el precio del limón.
  function market(name, products) {
    const key = keyOf(name);
    if (!key || !Array.isArray(products)) return null;
    const wanted = ALIAS.get(key);
    const found = products.filter(x => (wanted ? x.n === wanted : keyOf(x.n) === key))
      .sort((a, b) => Object.keys(b.p).length - Object.keys(a.p).length)[0];
    if (!found) return null;
    const places = Object.entries(found.p).sort((a, b) => a[1] - b[1]).map(([place, price]) => ({ place, price }));
    const last = places[places.length - 1];
    const less = places.length > 1 ? Math.round((1 - places[0].price / last.price) * 100) : 0;
    // Con menos de 5 % de diferencia no se recomienda un lugar.
    return { name: found.n, unit: found.u, places, less, best: less >= 5 ? places[0].place : null };
  }

  // Reparte los artículos por el lugar donde conviene comprarlos.
  function plan(items, products) {
    const out = { feria: [], super: [], carniceria: [], panaderia: [], same: [], unknown: [] };
    for (const item of items) {
      const m = market(item.name, products);
      out[!m || m.places.length < 2 ? 'unknown' : m.best || 'same'].push({ item, m });
    }
    return out;
  }

  // Jumbo devuelve algo aunque no tenga lo pedido: solo sirven los que nombran todo lo buscado.
  function isMatch(query, name) {
    const has = new Set(words(name));
    const want = core(query);
    return want.length > 0 && want.every(w => has.has(w));
  }

  // El más conveniente entre los que se venden en la misma medida que la mayoría.
  function cheapest(products) {
    const by = {};
    for (const p of products) if (p.unit) (by[p.unit.of] ||= []).push(p);
    const same = Object.values(by).sort((a, b) => b.length - a.length)[0] || [];
    return same.length > 1 ? same.reduce((a, b) => (b.unit.price < a.unit.price ? b : a)) : null;
  }

  // Revisa la respuesta del servicio antes de usarla o guardarla.
  function cleanMarket(d) {
    const day = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
    if (!d || !day(d.from) || !day(d.to) || !Array.isArray(d.products)) return null;
    const PLACES = ['feria', 'super', 'carniceria', 'panaderia'];
    const products = d.products.filter(x => x && typeof x.n === 'string' && typeof x.u === 'string' && x.p && typeof x.p === 'object')
      .map(x => ({ n: x.n, u: x.u, p: Object.fromEntries(Object.entries(x.p).filter(([k, v]) => PLACES.includes(k) && Number.isFinite(v) && v > 0)) }))
      .filter(x => Object.keys(x.p).length);
    return products.length ? { from: d.from, to: d.to, products } : null;
  }

  const api = { info, market, plan, isMatch, cheapest, cleanMarket };
  if (typeof module === 'object') module.exports = api;
  else root.Guia = api;
})(this);
