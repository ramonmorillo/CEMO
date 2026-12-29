# CEMO · Auditoría funcional del cuaderno de simulación

**Dictamen técnico provisional.** La recogida clínica estructurada se puede ensayar con casos ficticios. El cuaderno todavía no permite evaluar el objetivo principal. El calendario probado es el de simulación acordado, con decisiones que requieren conciliación documental.

## Decisiones posteriores a la auditoría
Se adoptan [los criterios de validación y análisis](ANALISIS.md). CEMO será la plataforma única. IEXPAC se administrará por personal externo en ambas visitas. Se aplican 12 meses ±28 días y edad superior a 18 años cumplidos. La tabla conserva los hallazgos del corte anterior para trazabilidad.
## Hallazgos iniciales

| Prioridad | Fuente | Hallazgo | Decisión pendiente |
|---|---|---|---|
| 1 | Protocolo pp. 7–9, 15–16, 20 | La comparación basal y final de experiencia necesita dos IEXPAC. Los instrumentos siguen inactivos. La tabla señala evaluación externa en ambos momentos y el texto menciona al farmacéutico de inclusión al inicio. | Aclarar quién administra el basal, verificar las versiones y los permisos y probar un circuito separado. No generar resultados ficticios por defecto. |
| 1 | Pp. 9, 15, 20–21 | Con la ventana anual y la semana 48, una misma fecha puede tener distinta clasificación. Para inclusión el 01/02/2027, la semana 48 cae el 03/01/2028 y la ventana anual empieza el 04/01/2028. | Mantener el aniversario ±28 días para las pruebas. Conciliar la referencia antes de fijar la población por protocolo. |
| 1 | Pp. 18–21 | REDCap figura como plataforma. La versión de prueba usa otro sistema. El coordinador puede registrar una inclusión. Registrar datos no acredita quién obtuvo el consentimiento. | Verificar responsabilidades, documentación de origen, plataforma y autorizaciones. No se asigna al coordinador la obtención del consentimiento. |
| 1 | Pp. 7 y 19 | La simulación incluye desde los 18 años y admite apoyo. El texto usa mayores de 18 y exige autonomía para cuestionarios. La primera consulta del subgrupo exploratorio debe conciliarse con el seguimiento previo. | Confirmar los criterios exactos antes del reclutamiento. Mantener el registro identificativo local y separado para todos los firmantes, incluidos los no incorporados. |
| 2 | Pp. 16–18 | Se excluyen 16 textos libres. Las cifras de dosis, fatiga y seguridad pierden su contexto en el corte. No se puede equiparar un texto ausente con ausencia de evento. | Acordar codificación de medicamentos, escalas, parámetros, unidades y eventos. No combinar cifras heterogéneas. |
| 2 | Pp. 20–21 | El estado de visita cerrada no confirma seguimiento completo. No se ha implementado el plan estadístico íntegro ni la justificación de discrepancias con documentos fuente. | Validar poblaciones, definición de mejora, manejo de retiradas, firma global del cuaderno y análisis en SPSS 29. |

## Matriz de requisitos transversales

Los nombres de tablas clínicas llevan el prefijo cemo_ en el esquema public. Las referencias de página remiten al protocolo. Las decisiones operativas de simulación no equivalen a requisitos aprobados.

| Página | Pantalla o proceso | Datos | Comprobación | Salida o limitación |
|---|---|---|---|---|
| 7, 19–20, 28 | Selección, consentimiento y retirada | patients | scripts/test-db.cjs | pacientes incluye fechas, decisión de conservación y código. La versión del consentimiento se consulta en la ficha. No se exportan identificadores directos. |
| 9, 15, 18 | Calendario y canales | visits | followup.test.ts, test-db.cjs | visitas, con fecha, canal, programación y cierre. Visitas adicionales repetibles. |
| 7, 13–15 | CMO y evolución | scores | model.test.ts, trace.test.ts, test-db.cjs | prioridad y codigos_cmo. Edad basal fija. El uso de etnia, las definiciones clínicas y la actualización de la edad necesitan revisión. |
| 15–17 | Cuestionarios | Sin captura activa | review.test.ts | No hay puntuaciones de experiencia, satisfacción, calidad de vida ni Morisky-Green. Instrumento de adherencia de S24 pendiente. |
| 16–17 | EDSS y actividad | records | study.test.ts, trace.test.ts | pacientes distingue ausencia de visita, visita abierta y ausencia de EDSS. Cambio final menos basal solo con ambos datos y visitas cerradas. |
| 17–18 | Actuaciones y recursos | records, visits | trace.test.ts | registros y visitas. El recuento refleja entradas documentadas, no eventos únicos adjudicados. |
| 18, 20 | Cierre y revisión | visits, propuesta privada visit_reviews | review.test.ts, test-db.cjs | Cierre exportado. Confirmación local separada, sin equivalencia acreditada con aprobación global. |
| 20 | Revisión y recuperación | records.revision, auditoría privada | reconcile.test.ts, saveGuard.test.ts, test-db.cjs | registros contiene la revisión actual. El fichero de análisis excluye el historial privado. |
| 20–21 | Exportación y calidad | Lecturas sucesivas por centro | study.test.ts, trace.test.ts | control, diccionario y cobertura. No es una instantánea transaccional. No imputar ni considerar los vacíos como incidencias definitivas. |

## Matriz de campos clínicos

Cada fila vincula la página principal con la sección del formulario, el código almacenado en cemo_records.data y el corte CEMO-2.1. La página puede corresponder al concepto general y no prescribe por sí sola el tipo o la frecuencia de registro. Todas incluye EXTRA. R significa registros. V significa visitas. Los textos excluidos permanecen en la recogida de simulación. Los campos estructurados no repetibles también tienen recuentos en cobertura.

Para cada fila, tests/contract.json fija las visitas del escenario. scripts/test-db.cjs comprueba inserción y lectura o rechazo por visita. tests/trace.test.ts contrasta formularios, conservación de valores y exclusiones analíticas. La comprobación de visibilidad en Chromium usó servicios simulados. Las pruebas técnicas no validan por sí solas la pertinencia clínica.

| Pág. | Sección | Campo | Código | Visitas | Corte |
|---|---|---|---|---|---|
| 16 | Cohorte | Sexo | SEX | V0 | R y V |
| 16 | Cohorte | Estudios | EDUCATION | V0 | R y V |
| 16 | Cohorte | Profesión | OCCUPATION | V0 | Excluido |
| 16 | Cohorte | Apoyo familiar | FAMILY_SUPPORT | V0 | R y V |
| 16 | Cohorte | Tabaquismo | SMOKING | V0 | R y V |
| 16 | Cohorte | Cigarrillos al día | CIG_DAY | V0 | R y V |
| 16 | Cohorte | Años fumando | SMOKE_YEARS | V0 | R y V |
| 16 | Cohorte | Años desde abandono | QUIT_YEARS | V0 | R y V |
| 16 | Cohorte | Año de diagnóstico | DX_YEAR | V0 | R y V |
| 7 | Cohorte | Primera consulta e inicio de tratamiento | NAIVE | V0 | R y V |
| 16 | Exploración | Peso (kg) | WEIGHT | V0 VF | R y V |
| 16 | Exploración | Altura (cm) | HEIGHT | V0 VF | R y V |
| 16 | Exploración | Forma clínica | MS_TYPE | V0 VF | R y V |
| 16 | Exploración | Años de evolución | MS_DURATION | V0 VF | R y V |
| 16 | Exploración | Progresión documentada | PROGRESSION | V0 VF | R y V |
| 16 | Exploración | EDSS | EDSS | V0 VF | R y V |
| 16 | Exploración | Fatiga | FATIGUE | V0 VF | R y V |
| 16 | Exploración | Espasticidad | SPASTICITY | V0 VF | R y V |
| 16 | Exploración | Dolor neuropático | NEURO_PAIN | V0 VF | R y V |
| 16 | Exploración | Alteraciones urinarias | URINARY | V0 VF | R y V |
| 16 | Exploración | Alteraciones intestinales | BOWEL | V0 VF | R y V |
| 16 | Exploración | Equilibrio alterado | BALANCE | V0 VF | R y V |
| 16 | Exploración | Alteración cognitiva | COGNITION | V0 VF | R y V |
| 16 | Exploración | Alteración del ánimo | MOOD | V0 VF | R y V |
| 17 | Exploración | Marcha alterada | GAIT | V0 VF | R y V |
| 17 | Exploración | Escala de fatiga | FATIGUE_SCALE | V0 VF | Excluido |
| 17 | Exploración | Intensidad de fatiga | FATIGUE_SCORE | V0 VF | R y V |
| 17 | Exploración | Impacto de espasticidad | SPAST_IMPACT | V0 VF | Excluido |
| 16 | Actividad previa | Brotes del año previo | RELAPSES_PRE | V0 | R y V |
| 17 | Evolución | Brotes en seguimiento | RELAPSES_FU | VF | R y V |
| 17 | Entorno | Autonomía básica | BASIC_AUTONOMY | V0 | Excluido |
| 17 | Entorno | Autonomía instrumental | INSTR_AUTONOMY | V0 | Excluido |
| 17 | Entorno | Acceso a móvil | MOBILE_ACCESS | V0 | R y V |
| 17 | Entorno | Acceso a internet | INTERNET_ACCESS | V0 | R y V |
| 17 | Entorno | Acceso a vídeo | VIDEO_ACCESS | V0 | R y V |
| 17 | Entorno | Apoyo social | SOCIAL_SUPPORT | V0 | Excluido |
| 17 | Entorno | Necesita cuidador | CAREGIVER | V0 | R y V |
| 17 | Entorno | Distancia al centro | DISTANCE | V0 | R y V |
| 17 | Entorno | Barrera económica | ECON_BARRIER | V0 | R y V |
| 17 | Entorno | Barrera cognitiva | COG_BARRIER | V0 | R y V |
| 17 | Entorno | Barrera física | PHYSICAL_BARRIER | V0 | R y V |
| 17 | Entorno | Barrera organizativa | ORG_BARRIER | V0 | R y V |
| 17 | Adherencia | Dispensaciones recogidas | DISP_COLLECTED | V0 S24 VF | R y V |
| 17 | Adherencia | Dispensaciones previstas | DISP_EXPECTED | V0 S24 VF | R y V |
| 17 | Adherencia | Adherencia concomitante | CONCOMITANT_ADH | V0 S24 VF | Excluido |
| 17 | Revisión | Interacciones | DDI | V0 VF | Excluido |
| 17 | Revisión | Necesidad de monitorización | MONITORING | V0 VF | R y V |
| 16 | Medicación | Medicamento | DRUG | Todas | Excluido |
| 16 | Medicación | Tipo de tratamiento | CLASS | Todas | R |
| 17 | Medicación | Dosis | DOSE | Todas | R |
| 16 | Medicación | Unidad | UNIT | Todas | Excluido |
| 17 | Medicación | Frecuencia | FREQUENCY | Todas | Excluido |
| 17 | Medicación | Cambio de tratamiento | DMT_CHANGE | Todas | R |
| 16 | Medicación | Motivo | REASON | Todas | R |
| 17 | Seguridad | Evento adverso | DMT_AE | Todas | Excluido |
| 17 | Seguridad | Infección | INFECTION | Todas | Excluido |
| 17 | Seguridad | Cribado o sospecha de PML | PML | Todas | Excluido |
| 17 | Seguridad | Parámetro de seguridad | SAFETY_PARAM | Todas | Excluido |
| 17 | Seguridad | Valor | VALUE | Todas | R |
| 17 | Seguridad | Unidad de medida | MEASURE_UNIT | Todas | Excluido |
| 17 | Actuación | Actuación | ACTION | Todas | R |
| 18 | Actuación | Coordinación | COORDINATION | Todas | R |
| 18 | Recursos | Urgencias por EM | EMERGENCY | Todas | R |
| 18 | Recursos | Ingreso por EM | HOSPITALIZATION | Todas | R |

## Resultado de la ejecución local

- Compilación correcta y 66 pruebas de aplicación superadas.
- PostgreSQL 17.12 desechable con autenticación simulada. 526 controles superados, incluidos 192 pares campo y visita admitidos con lectura del valor, 256 rechazos esperados y 78 controles adicionales. Se revirtió la transacción.
- Chromium mostró 63 campos en V0, 17 en semanas 1–4, 17 en S12, 20 en S24, 17 en S36, 41 en VF y 17 en EXTRA. Se verificaron los controles renderizados por sección, no una entrevista clínica completa.
- Dos interrupciones simuladas, antes y después de insertar, dejaron una única fila. Se compararon nombres, columnas y filas de las ocho hojas y CSV. Se excluyeron los valores de control de la comparación porque la hora de generación cambia entre descargas. Se comprobó la presencia de las columnas en la sintaxis de importación.
- Sin pruebas conectadas, instalación de firma, ejecución en SPSS de escritorio, revisión clínica independiente ni publicación. Este documento no autoriza datos reales.
