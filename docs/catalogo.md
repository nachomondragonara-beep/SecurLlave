# Catálogo de Planes y Protocolo Operativo · SecurLlave

## 1. Modelo de Servicio: Guarda Llaves Puro
SecurLlave custodia de forma física y anónima una copia de llave que el cliente ya posee durante 12 meses. La cuota anual incluye la recogida inicial en Punto Neutral y la custodia; cuando el cliente necesita su llave, solicita el envío urgente aparte por uso.

## 2. Planes Vigentes (Fuente única en `lib/precios.mjs`)
| Plan | Token | Tarifa | Capacidad | Incluye |
| :--- | :--- | :---: | :--- | :--- |
| **Básico** | `__P_PLAN_BASICO` | **7 €/año** | **1 llave** | Recogida en Punto Neutral + custodia anónima 12 meses. Envío urgente aparte por uso. |
| **Intermedio** *(Destacado)* | `__P_PLAN_INTERMEDIO` | **23 €/año** | **2 a 5 llaves** | Recogida en Punto Neutral + custodia anónima 12 meses (hogar, pareja, familiares, trastero). Envío urgente aparte por uso. |
| **Empresa** | Contacto B2B | **A medida** | Flotas / Multi-llave | Solución dedicada para aseguradoras de hogar, alquileres temporales/Airbnb, renting de coches y grandes tenedores. |

## 3. Seguridad en 5 Capas (Objeciones clave)
1. **Zero-Address:** Nunca solicitamos ni almacenamos calle, portal ni piso del cliente.
2. **Sobre opaco `VOID` + firma cruzada:** El propio cliente cierra el sobre (`8 × 12 cm`) y firma cruzando el precinto inviolable.
3. **Código aleatorio `X.X.X`:** El sobre físico solo lleva una etiqueta numérica anónima (ej. `1.4.8`), sin nombres.
4. **Bases de datos separadas:** La identidad del titular y el archivo físico `X.X.X` nunca comparten tabla.
5. **Punto Neutral + PIN 2FA:** Entrega exclusiva en lugar público acordado (cafetería/plaza) validando palabra clave y PIN temporal de 4 dígitos.

## 4. Ámbito Geográfico y Contacto
- **Zona piloto:** Madrid Norte (Sanchinarro, Hortaleza, Las Tablas, Barrio del Pilar, Alcobendas, San Sebastián de los Reyes) y Madrid Capital.
- **Canales:** `https://securllave.com` · `info@securllave.com` · Tel/WhatsApp `__WA_*` (`633 654 734`).