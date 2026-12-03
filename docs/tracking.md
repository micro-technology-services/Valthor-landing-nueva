# Medición del sitio (valthor.app): guía para marketing

Esta guía explica qué mide el sitio, qué eventos encuentras en el `dataLayer` de Google Tag Manager (GTM), cómo funciona el consentimiento de cookies y cómo pasar de las etiquetas fijas del código a GTM sin perder datos.

## 1. Quién mide qué

| Qué | Dónde vive | Quién lo maneja |
| --- | --- | --- |
| **Medición web**: visitas, clics en botones, audiencias, remarketing (GA4, Google Ads, Meta Pixel, Microsoft Clarity) | Contenedor de **Google Tag Manager** | Marketing, desde GTM, sin tocar el código |
| **Conversiones de negocio**: Lead, Schedule (turno), Purchase (venta) | **Valthor**, del lado del servidor: Meta CAPI y subida de conversiones offline a Google Ads | Valthor, con los datos reales del contacto |

### La regla de oro

> **Lead, Schedule y Purchase solo salen de Valthor, del lado del servidor. El Pixel web usa únicamente PageView, ViewContent y Contact.**

Por qué: un clic en «Hablar por WhatsApp» no es un lead. El lead existe cuando la persona escribe y Valthor crea el contacto, y la venta cuando se cierra. Si el Pixel o Google Ads reciben además un «Lead» desde la web, cada contacto se cuenta dos veces y las campañas se optimizan hacia clics, no hacia ventas.

En la práctica:

- **Meta Pixel (en GTM)**: `PageView` en todas las páginas, `Contact` en `cta_click` con `cta_type` = `whatsapp_click` o `booking_click`, y `ViewContent` si quieres marcar páginas clave (planes, rubros). Nunca `Lead`, `Schedule`, `Purchase`, `StartTrial` ni `CompleteRegistration` desde la web.
- **Google Ads (en GTM)**: el Conversion Linker y la etiqueta de remarketing en todas las páginas. Si quieres una conversión por clic en WhatsApp, créala como **secundaria** (solo observación). Las **principales**, las que optimizan las campañas, son las que sube Valthor (contacto, turno, venta).
- **GA4 (en GTM)**: puedes usar todos los eventos de la sección 3. Si marcas `cta_click` como evento clave, que sea para informes, no para importarlo a Google Ads como conversión principal.

## 2. Los dos modos del sitio

El modo se elige con la variable `PUBLIC_GTM_ID` en Vercel.

| | Modo actual (sin `PUBLIC_GTM_ID`) | Modo GTM (`PUBLIC_GTM_ID=GTM-XXXXXXX`) |
| --- | --- | --- |
| Qué carga el sitio | Etiqueta de Google Ads `AW-18428663865` fija en el código, más GA4 y Meta Pixel si están `PUBLIC_GA4_ID` / `PUBLIC_META_PIXEL_ID` | **Solo** el contenedor de GTM. Las etiquetas fijas, GA4 y el Pixel del código no se cargan |
| Clics en botones | El código llama a `gtag()` y `fbq()` directamente | El código solo empuja `cta_click` al `dataLayer`; GTM decide qué etiquetas se disparan |
| Consentimiento | Consent Mode solo para Europa | Consent Mode v2 para todos, antes de que cargue GTM |

Pasar de un modo al otro es **cambiar una variable y volver a publicar**. No hay que tocar código.

### Cómo hacer el cambio sin perder datos

1. **Arma el contenedor en GTM antes del cambio** y deja replicado lo que hoy hace el código, para que no haya un hueco:
   - Google Ads: Conversion Linker en todas las páginas y la etiqueta de Google `AW-18428663865`.
   - La conversión de Google Ads `AW-18428663865/ygb_CIXQ2e0cELmwvNNE`: hoy se dispara en los clics de WhatsApp, agenda y «Probar gratis». Recréala con el activador `cta_click` (y revisa en Google Ads si conviene dejarla como secundaria, ver sección 1).
   - GA4 con tu ID de medición, si ya lo usabas.
   - Meta Pixel: `PageView` y `Contact` (sección 1). Con la regla de oro, el `Lead` que el código manda hoy en los clics de WhatsApp y agenda **no** se recrea en GTM.
   - Microsoft Clarity, si lo vas a usar.
   - El consentimiento de cada etiqueta (sección 4).
2. **Publica el contenedor** en GTM (botón «Enviar» → «Publicar»).
3. **Prueba en una vista previa de Vercel**: en Vercel → Project → Settings → Environment Variables, carga `PUBLIC_GTM_ID` **solo para Preview** y vuelve a desplegar una rama de prueba. Abre la vista previa con el modo «Vista previa» de GTM (Tag Assistant) y revisa que se disparen las etiquetas.
4. **Producción**: carga `PUBLIC_GTM_ID` también para **Production** y, en Vercel → Deployments, toca **Redeploy** en el último despliegue de producción. En 1 o 2 minutos el sitio pasa a GTM.
5. **Para volver atrás**: borra `PUBLIC_GTM_ID` de Production y haz Redeploy, o usa **Instant Rollback** al despliegue anterior. El modo actual vuelve exactamente como estaba.

> Las variables `PUBLIC_*` se leen al construir el sitio: después de cambiar cualquiera, hay que volver a desplegar.

## 3. Eventos del dataLayer (modo GTM)

En el modo actual el código no empuja estos eventos.

| Evento | Cuándo | Parámetros |
| --- | --- | --- |
| *(sin evento)* | Al empezar la página, antes de GTM | `consent_region` (`eu` u `other`), `consent_state` (`granted`, `denied` o `pending`) |
| `attribution_ready` | Al empezar la página, si hay consentimiento (en Europa, al aceptar) | `first_touch`, `last_touch` (ver abajo) |
| `gtm.js` | Cuando carga el contenedor | — |
| `consent_update` | Cuando la persona elige en el aviso de cookies | `consent_state` (`granted` o `denied`), `consent_region` |
| `cta_click` | Clic en un botón de llamada a la acción | `cta_type`, `cta_location`, `link_url` |
| `form_submit` | Envío correcto del formulario de las guías (tutoriales) | `form_name` (`tutorial_guide`), `tutorial_slug` |

### `cta_click`

| Parámetro | Valores |
| --- | --- |
| `cta_type` | `whatsapp_click` (botones de WhatsApp y botón flotante), `booking_click` («o agendá una llamada»), `trial_start_click` («Probar gratis») |
| `cta_location` | Dónde está el botón: `header`, `hero`, `agent`, `steps`, `closing`, `floating`, `page-hero`, `faq-final`, `planes-final`, `404`, `tutorial-gate`, `tutorial-closing`, `landing-<página>` (por ejemplo `landing-rubros/gimnasios`) |
| `link_url` | La dirección final del botón, con los parámetros de campaña ya agregados |

En un clic normal, el sitio espera hasta 1,2 segundos a que GTM termine de disparar las etiquetas antes de cambiar de página (`eventCallback`), para que el clic no se pierda. Con Ctrl/Cmd o clic del medio no espera.

### `attribution_ready`

Dos objetos con la misma forma:

- `first_touch`: la primera visita de esa persona. Se guarda 90 días y no se pisa.
- `last_touch`: la última visita que llegó con parámetros de campaña (`null` si nunca hubo).

| Campo | Qué es |
| --- | --- |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` | Las UTM de la URL de llegada (solo las que vinieron) |
| `gclid`, `gbraid`, `wbraid` | Identificador de clic de Google Ads (`gbraid`/`wbraid` en iPhone) |
| `fbclid` | Identificador de clic de Meta |
| `referrer` | Sitio de donde vino, sin parámetros (vacío si entró directo o desde el mismo sitio) |
| `landing_path` | Página donde entró, sin parámetros |
| `captured_at` | Fecha y hora de la visita |

En GTM, crea variables de tipo **Variable de capa de datos** con nombres como `first_touch.utm_source` o `last_touch.gclid`. Quedan disponibles en todos los eventos posteriores de la página.

> `attribution_ready` llega **antes** que `gtm.js`. Úsalo para leer los datos en variables, no como activador de etiquetas que necesiten la configuración de GA4 ya cargada.

## 4. Consentimiento de cookies

Se mantiene la regla de siempre:

- **Europa** (EEE, Reino Unido y Suiza, según la zona horaria del navegador): la persona ve el aviso de cookies. Hasta que acepta, todo arranca **denegado** y **GTM no se carga**. Su elección queda guardada en el navegador y puede cambiarla desde «Configurar cookies», al pie de la página.
- **Resto del mundo**: todo arranca **concedido**, como hasta ahora.

Lo que hace el código en modo GTM, en este orden:

1. Antes de que cargue GTM, fija los valores por defecto de **Consent Mode v2**: `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization` y `personalization_storage` en `granted` o `denied` según la regla de arriba; `functionality_storage` y `security_storage` siempre en `granted`. Si arranca denegado, también activa `ads_data_redaction`.
2. Cuando la persona elige en el aviso, manda la **actualización** del consentimiento (`consent update`) con su elección y el evento `consent_update`. Si aceptó, carga GTM en ese momento.

Qué tienes que configurar en GTM:

- Las etiquetas de Google (GA4, Google Ads) respetan Consent Mode solas.
- **Meta Pixel y Clarity no leen Consent Mode.** En cada una, en «Configuración avanzada → Configuración de consentimiento», elige «Requerir consentimiento adicional» con `ad_storage` (Pixel) y `analytics_storage` (Clarity). Así, si alguien acepta y después rechaza desde «Configurar cookies», dejan de dispararse.

Sobre Europa: el sitio usa el modo **básico** (GTM no carga sin consentimiento). El modo **avanzado** cargaría GTM igual y mandaría a Google señales sin cookies para modelar conversiones, pero eso implica enviar datos antes de que la persona acepte: es una decisión legal, y por ahora no se hace.

> La política de privacidad (`/privacidad#cookies`) y el aviso de cookies nombran a Google Tag Manager, Google Analytics, Google Ads, el Píxel de Meta y Microsoft Clarity, y explican la atribución. Si agregas **otra** herramienta en GTM (Hotjar, TikTok, LinkedIn…), avisa antes de publicarla para sumarla a la política. Clarity tiene que quedar con el enmascarado por defecto («Balanced» o «Strict»), porque la política dice que oculta lo que se escribe en los formularios.

### Carga diferida

Como hasta ahora, GTM carga **en la primera interacción** (tocar, hacer scroll, una tecla) **o 3 segundos después** de que termina de cargar la página. Esto no rompe el consentimiento: los valores por defecto ya están en el `dataLayer` y GTM los lee primero cuando carga.

Lo que se gana y lo que se pierde:

- **Se gana** velocidad: la página se ve y responde antes, y eso mejora las Core Web Vitals (y el SEO).
- **Se pierde** a quien se va en menos de 3 segundos sin tocar nada: esa visita no llega a GA4 ni a las audiencias. Los clics no se pierden: un clic ya cuenta como interacción, carga GTM y el sitio espera hasta 1,2 segundos a que se disparen las etiquetas.

Si prefieres medir todo aunque la página sea un poco más lenta, carga `PUBLIC_GTM_LOAD=immediate` en Vercel y vuelve a desplegar: GTM carga apenas empieza la página (siempre que haya consentimiento).

## 5. Atribución y links de WhatsApp

### Qué guarda el sitio

En cada visita, el sitio lee de la URL las UTM, `gclid`, `gbraid`, `wbraid` y `fbclid`, más el sitio de origen y la página de entrada, y los guarda en el navegador (`localStorage`, 90 días): la primera visita y la última que llegó con campaña. En Europa, sin consentimiento, no guarda nada: solo los usa en la página que se está viendo.

### Botones de WhatsApp a través de Valthor

Los botones de WhatsApp pueden pasar por el **link de campaña de Valthor** (`https://platform.valthor.app/c/{código}`) en lugar de ir directo a `wa.me`:

1. La persona toca el botón. El sitio le agrega al link las UTM y el `gclid`/`gbraid`/`wbraid` guardados (de la última visita con campaña o, si no hubo, de la primera).
2. Valthor cuenta el clic y abre WhatsApp con el mensaje guardado en el link y su código (`ref. CÓDIGO`).
3. Cuando la persona escribe, el contacto queda con el **origen** «link de campaña» y el nombre del link.
4. Si el clic venía de un anuncio de Google (`gclid`, `gbraid` o `wbraid`), Valthor guarda también ese clic con sus UTM, lo ata al contacto y, cuando hay venta, la sube a Google Ads.

> Valthor guarda las UTM **solo junto a un identificador de clic de Google**. Una visita con UTM pero sin `gclid` (un posteo, un mail, Meta) igual queda como «link de campaña» con el nombre del link, pero sin las UTM. Para distinguir ese tráfico, usa links distintos por ubicación (abajo).

### Configurar los links

1. En Valthor → **Campañas → Links**, crea un link con el número de WhatsApp de ventas y el mensaje (por ejemplo «Hola, quiero ver una demo de Valthor»). Copia el código de 6 caracteres (o el link entero).
2. En Vercel, carga `PUBLIC_WA_LINK_DEFAULT` con ese código y vuelve a desplegar. Todos los botones de WhatsApp pasan por ese link.
3. **Opcional, por ubicación**: para medir por separado un botón, crea otro link en Valthor y cárgalo en `PUBLIC_WA_LINK_<UBICACIÓN>`. La ubicación es el `cta_location` en mayúsculas, con `-` y `/` como `_`:

| Botón | Variable |
| --- | --- |
| Botón flotante | `PUBLIC_WA_LINK_FLOATING` |
| Portada (arriba) | `PUBLIC_WA_LINK_HERO` |
| Sección final de la portada | `PUBLIC_WA_LINK_CLOSING` |
| Landing de gimnasios | `PUBLIC_WA_LINK_LANDING_RUBROS_GIMNASIOS` |
| Botón «Recíbela por WhatsApp» de las guías | `PUBLIC_WA_LINK_TUTORIAL_GATE` |

Sin variable, cada botón sigue yendo a `wa.me` como hasta ahora. Un código mal escrito se ignora (el botón queda en `wa.me`) y aparece un aviso en el log del despliegue de Vercel.

> **Guías (tutoriales)**: el botón «Recíbela por WhatsApp» hoy abre WhatsApp con «Hola, quiero la guía: {título}». Un link de Valthor manda siempre su propio mensaje guardado, así que ese botón **no** usa `PUBLIC_WA_LINK_DEFAULT`: solo pasa por Valthor si cargas `PUBLIC_WA_LINK_TUTORIAL_GATE`, con un link cuyo mensaje sirva para todas las guías (por ejemplo «Hola, quiero una guía de Valthor»). El título de la guía deja de llegar en el mensaje.

### Formulario de las guías

El formulario «Desbloquea la guía completa» manda a Valthor, además de los datos de la persona, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid` y `wbraid` (los que haya). Valthor usa `gclid` y `utm_campaign`; el resto queda guardado en el envío. Sin campaña, `utm_campaign` sigue siendo `tutoriales`.

## 6. Verificación de Bing

Para Bing Webmaster Tools, elige la verificación por **etiqueta meta** y copia solo el valor de `content` de `<meta name="msvalidate.01" content="…">` en la variable `PUBLIC_BING_VERIFICATION`. Vuelve a desplegar y toca «Verificar» en Bing.

## 7. Variables de entorno (Vercel)

| Variable | Para qué | Ejemplo |
| --- | --- | --- |
| `PUBLIC_GTM_ID` | Activa el modo GTM. Vacía = modo actual | `GTM-ABC1234` |
| `PUBLIC_GTM_LOAD` | Opcional. `immediate` carga GTM sin esperar | `immediate` |
| `PUBLIC_WA_LINK_DEFAULT` | Link de Valthor para todos los botones de WhatsApp | `K7M3QX` |
| `PUBLIC_WA_LINK_<UBICACIÓN>` | Opcional, link para un botón en particular | `PUBLIC_WA_LINK_FLOATING=P4RT9Y` |
| `PUBLIC_BING_VERIFICATION` | Verificación de Bing | `1A2B3C…` |
| `PUBLIC_GA4_ID`, `PUBLIC_META_PIXEL_ID` | Solo modo actual; en modo GTM se ignoran | — |

## 8. Prueba completa

1. Abre `https://www.valthor.app/?utm_source=test&utm_medium=cpc&utm_campaign=prueba&gclid=test123` en una ventana de incógnito.
2. En la consola del navegador (F12): `localStorage.getItem('valthor_attribution')` muestra la visita con `utm_source: "test"` y `gclid: "test123"`.
3. Pasa el mouse sobre un botón de WhatsApp: el link es `https://platform.valthor.app/c/<código>?utm_source=test&utm_medium=cpc&utm_campaign=prueba&gclid=test123`.
4. En modo GTM, con la vista previa de GTM abierta: aparecen `attribution_ready` y, al tocar el botón, `cta_click` con `cta_type: whatsapp_click`.
5. Toca el botón y manda el mensaje que se abre en WhatsApp (con `ref. CÓDIGO-…`) desde un número que no sea contacto todavía.
6. En Valthor, el contacto nuevo tiene como **origen** el link de campaña (con su nombre), y en Campañas → Links ese link suma un clic, un clic de Google y un contacto.
7. Vuelve a entrar al sitio sin parámetros y toca otra vez WhatsApp: el link sigue llevando `utm_source=test&gclid=test123` (quedó guardado).
