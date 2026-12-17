He construido TARS, mi propio hub de agentes de IA. 🛰️

Muchas herramientas de IA te dan un agente. Yo quería otra cosa: un solo sitio desde el que hablar con todos mis agentes, por voz o por texto, y que un orquestador decida a quién encargar cada cosa.

Hoy TARS coordina dos sistemas:

🗂️ Agentes personales: revisan mi correo, el calendario y las notas de reuniones, y me resumen lo importante del día.
💻 Agentes de código: planifican un cambio, lo programan, pasan los tests, lo revisan y abren la PR.

Lo que más me gusta del resultado:

→ Ves a los agentes trabajar en directo. El núcleo central despliega el flujo y muestra qué sistema está activo y qué hace cada agente.
→ Todo pasa por TARS. Ninguna acción se salta al orquestador, que aplica sus reglas y un control de seguridad antes de actuar.
→ Es modular. Añadir un sistema nuevo es conectar otro equipo de agentes al hub.
→ Corre en local, con una interfaz de diseño propio.

Por debajo: Claude Agent SDK, un backend en Python (FastAPI) y un frontal en React con el núcleo animado en Canvas.

En el vídeo, una recreación con datos de ejemplo de dos encargos típicos: «¿Qué tengo hoy?» y «Añade modo oscuro a la web del portfolio y abre una PR».

¿Qué sistema de agentes conectaríais vosotros al hub?

#IA #AgentesIA #Claude #Automatización #DesarrolloDeSoftware
