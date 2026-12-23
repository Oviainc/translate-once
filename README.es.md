# Traducir una vez (Translate Once)

Translate Once da a cualquier sitio cada idioma, sin deriva: el texto se traduce una sola vez, en el momento de la construcción, se guarda en archivos de diccionario del repositorio y se sirve mediante una simple consulta en tiempo de ejecución, para propietarios de sitios que quieren muchos idiomas sin traducción automática en directo.

![Vista previa de la herramienta: la página de demostración en francés, con el número de diccionarios entregados, cero llamadas de red al cambiar de idioma y cero deriva](assets/preview.svg)

**Pruébelo:** https://oviainc.github.io/translate-once/

## Lo que construimos

Construimos esta herramienta para el problema que conoce todo sitio multilingüe: una traducción que ocurre en directo, mientras un visitante lee, puede formular la misma frase de otra manera en visitas distintas, aplana los términos que importan a una marca y cuesta una llamada de red en cada cambio. Aquí la traducción ocurre una vez, antes de cualquier visita, y la página después solo consulta palabras.

Con esta herramienta, nosotros:

- **Traducimos una vez, en la construcción**: una cadena de construcción lee un diccionario fuente (`i18n/en.json`), produce un archivo de diccionario por idioma y los entrega con el sitio; en tiempo de ejecución, la biblioteca (`translate-once.js`) intercambia el texto desde esos archivos, y nada más
- **Servimos las mismas palabras en cada visita**: una consulta devuelve el texto guardado carácter por carácter, así que el texto no puede derivar entre visitas, entre dispositivos ni entre entregas que no tocaron el diccionario
- **Cambiamos de idioma al instante, sin llamada de red**: los diccionarios ya están en la página cuando un visitante elige un idioma, así que el cambio es una consulta local; la biblioteca no contiene ninguna recuperación, ningún código de petición, ningún servicio de traducción
- **Dejamos que el texto ajustado a mano siempre gane**: cada texto puede escribirlo o corregirlo una persona en un archivo ajustado a mano; la construcción lo toma primero y lo bloquea, y las construcciones posteriores lo conservan aunque la fuente automática formulara el texto de otra manera
- **Protegemos los términos que nunca deben cambiar**: los nombres de marca y las palabras elegidas están en una lista protegida; la construcción los enmascara antes de cualquier pasada automática y los restaura después, y la biblioteca puede comprobar que ningún término protegido falte en un diccionario entregado
- **Mantenemos exactos los marcadores**: los marcadores como `{name}` y `{price}` se enmascaran antes de la traducción automática y se restauran después, y el tiempo de ejecución solo los rellena con los valores que una página pasa, sin alterar nunca el marcador mismo
- **Publicamos el estado de calidad**: cada diccionario se entrega con un manifiesto (`i18n/manifest.json`) que marca cada texto como ajustado a mano o generado y lista cada hueco, para que lo terminado y lo que es un punto de partida quede abierto a revisión, texto a texto
- **Volvemos a la fuente con honestidad**: una clave sin texto en el idioma elegido muestra el texto fuente, y un idioma sin diccionario entregado muestra el texto fuente en todo, nunca una suposición automática en directo disfrazada de traducción
- **Probamos el producto en la propia página de demostración**: la página de demostración, en el enlace activo, funciona con esta biblioteca y estos diccionarios, lleva el selector completo de 76 idiomas, incluye un sitio ficticio de Verano Studio conectado como se conecta un sitio real, y ejecuta una comprobación sin deriva que cambia de idioma veinte veces y compara el texto después de cada cambio
- **Nos mantenemos locales ante todo**: sin cuenta, sin servidor, y el idioma que elige un visitante se guarda solo en el navegador de ese dispositivo

## Para quién lo construimos

Propietarios de sitios, estudios, tiendas, clínicas, oficios y editoriales que atienden a lectores en más de un idioma y no pueden aceptar un texto que cambia entre visitas: sitios de documentación, páginas de producto, páginas de reserva y de menús, y cualquier sitio donde una frase es una promesa y una promesa debe leerse igual cada vez.

## Cómo funciona

1. **Escribir la fuente una vez.** El sitio se escribe en un solo idioma fuente, cada texto bajo una clave en `i18n/en.json`, y las páginas marcan los textos con atributos `data-i18n`.
2. **Traducir una vez.** `node build/extract.js` reúne las claves en una lista de trabajo; `node build/generate.js` escribe un diccionario por idioma en `i18n/`, primero los archivos ajustados a mano, una fuente automática conectable para el resto, con marcadores y términos protegidos enmascarados durante la pasada automática; `node build/bundle.js` reúne los diccionarios entregados en `dictionaries.js` para las páginas que prefieren etiquetas de script.
3. **Servir para siempre.** La página carga la biblioteca y los diccionarios una vez. Elegir un idioma es una simple consulta. Añadir un idioma después es un paso de construcción, no un rediseño: generar, revisar, bloquear los textos que importan, entregar. El código de la página nunca cambia.

Los diccionarios de demostración de este repositorio llevan el inglés como fuente, el francés, el español, el alemán, el portugués y el italiano por completo ajustados a mano y bloqueados, y otros idiomas generados una vez por una fuente automática local cuando hay una disponible; el manifiesto declara, por idioma, exactamente cuántos textos están ajustados a mano, cuántos están generados y qué claves siguen siendo huecos.

## Cómo funciona la ventaja

- **El diccionario entregado es un activo que se acumula.** Cada corrección ajustada a mano se bloquea para siempre y se compone: la décima página que traduce un sitio reutiliza el texto bloqueado de las nueve primeras, así que el diccionario se vuelve más exacto y más valioso con cada página y cada corrección.
- **El coste de cambio crece con el diccionario.** Una herramienta rival puede copiar una biblioteca de consulta en un día; no puede copiar dos años de textos bloqueados, revisados, exactos para la marca, en cuarenta páginas. Irse significa abandonar ese activo o reconstruirlo texto a texto.
- **La profundidad de idioma es el nicho.** Los módulos de traducción en directo tratan cada idioma como una suposición automática nueva. Aquí los idiomas que más importan a una empresa reciben texto ajustado a mano y bloqueado, y los demás reciben un comienzo generado honesto, con el estado de calidad publicado en el manifiesto.
- **El ritmo semanal es el hábito.** Los sitios cambian cada semana, y cada cambio pasa por la misma construcción: extraer, generar, revisar, bloquear, entregar. El diccionario es donde vive el texto, así que la rutina sigue volviendo a él.
- **La ausencia de deriva es la confianza.** Un precio, una condición, una línea de seguridad se lee igual en la primera visita y en la número quinientas. Esa constancia la puede comprobar cualquiera, a la vista, en los archivos entregados.

## Velocidad

No hay ninguna llamada de traducción en tiempo de ejecución. Los diccionarios viajan con la página, cambiar de idioma es una consulta local en archivos ya cargados, y el trabajo que un servicio de traducción en directo haría en cada visita se hizo una vez, en la construcción, en la máquina de quien construye.

## Local ante todo y privado

No hay cuenta ni servidor. La biblioteca nunca recupera nada, las elecciones de idioma de los visitantes quedan en el almacenamiento local del navegador del dispositivo, y nada sobre un visitante sale de la página. La fuente automática de la construcción, cuando se usa una, funciona en la máquina de quien construye en el momento de la construcción y solo ve los textos del sitio, nunca datos de visitantes.

## Límites honestos

Un texto generado es un punto de partida, no una traducción terminada: lleva el significado, y una persona que conoce el idioma lo hace exacto. Aquí la calidad se bloquea texto a texto, así que un diccionario solo está tan terminado como su parte ajustada a mano, y el manifiesto dice claramente cuál es esa parte. Las fuentes automáticas varían en calidad según el idioma, y un idioma que la fuente automática no puede alcanzar queda como un hueco registrado hasta que se escriba un diccionario para él. La biblioteca traduce los textos que un sitio marca; no reescribe la estructura de las páginas, y los idiomas que se leen de derecha a izquierda aún necesitan una disposición de página que se lea bien en esa dirección.

## Uso

Abra la demostración, elija un idioma en el encabezado y vea cómo toda la página, incluido el sitio ficticio, cambia de una vez. Después ejecute la comprobación sin deriva. Para adoptarla: copie `translate-once.js` y los diccionarios `i18n/` en un sitio, marque los textos, ejecute la construcción y entregue.

## La versión gestionada: Never Miss a Customer

Creamos Translate Once como la puerta de entrada gratuita de **Never Miss a Customer**, el sistema de OVIA para responder y atender a cada cliente que llega. Los diccionarios siguen siendo gratuitos en cualquier caso, y siguen siendo suyos. Cuando un sitio supera los diccionarios llevados a mano, el sistema gestionado toma el mismo ritmo: textos extraídos a medida que las páginas cambian, diccionarios reconstruidos y revisados, idiomas nuevos añadidos sobre las mismas claves, y el texto bloqueado llevado a cada página. El sistema está simplemente ahí cuando el trabajo merece delegarse.

## Licencia

MIT, ver `LICENSE`.
