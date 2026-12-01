# Luciola — Privacy Policy / Política de Privacidade

*Last updated / Última atualização: 2026-12-01*

## English

Luciola runs entirely inside your browser. The hate-speech model is bundled with
the extension and executes locally.

- **No data collection.** The extension does not collect, store, or transmit any
  personal data, browsing history, or page content.
- **No network access.** The extension requests no network permission and makes
  no network requests. The text you analyze never leaves your device.
- **No accounts, no analytics, no cookies.**
- **What is stored:** only your preferences, saved in your browser's extension
  storage (`chrome.storage.sync`): the threshold, the on/off switch, whether
  the YouTube chat mode is on, and its sensitivity level. None of it contains
  page or chat content. If you are signed in to the browser, the browser itself
  may sync these preferences across your devices. The list of sites where you
  turned on "Always blur on" (site names only, no pages or content)
  is kept in `chrome.storage.local`: it stays on this device and is not synced.
- **When it runs:** (1) when you click the Luciola button on a page
  (`activeTab` permission); (2) automatically inside the YouTube live chat and
  live chat replay frames (`youtube.com/live_chat*`), unless you turn the chat
  mode off in the popup. In the chat, messages are scored in memory and blurred
  or not; the message text is discarded right after scoring and is not stored
  or sent anywhere; (3) automatically on the sites where you turned on "Always
  blur on". Each of these sites asks for permission for that site
  only, and unchecking it removes the permission. Page text is scored in memory
  in the same way and is not stored or sent anywhere. It does not run on any
  other site unless you click.

Questions: open an issue at
https://github.com/isasaade-23/luciola-extension/issues

## Português

A Luciola roda inteiramente dentro do seu navegador. O modelo de detecção de
discurso de ódio vem empacotado com a extensão e executa localmente.

- **Nenhuma coleta de dados.** A extensão não coleta, não armazena e não
  transmite dados pessoais, histórico de navegação ou conteúdo de páginas.
- **Nenhum acesso à rede.** A extensão não pede permissão de rede e não faz
  requisições. O texto que você analisa nunca sai do seu aparelho.
- **Sem contas, sem analytics, sem cookies.**
- **O que fica salvo:** só as suas preferências, no armazenamento de extensões
  do navegador (`chrome.storage.sync`): o limiar, o botão liga/desliga, se o
  modo chat do YouTube está ligado e o nível de sensibilidade. Nada disso contém
  conteúdo de página ou de chat. Se você estiver logada(o) no navegador, o
  próprio navegador pode sincronizar essas preferências entre os seus aparelhos.
  A lista de sites em que você ligou "Embaçar sempre em" (só o nome do
  site, sem páginas nem conteúdo) fica em `chrome.storage.local`: permanece
  neste aparelho e não é sincronizada.
- **Quando executa:** (1) quando você clica no botão da Luciola numa página
  (permissão `activeTab`); (2) automaticamente nos quadros do chat ao vivo e do
  replay do chat do YouTube (`youtube.com/live_chat*`), a menos que você
  desligue o modo chat no popup. No chat, as mensagens são pontuadas na memória
  e embaçadas ou não; o texto é descartado logo após a pontuação e não é
  guardado nem enviado a lugar algum; (3) automaticamente nos sites em que você
  ligou "Embaçar sempre em". Cada um pede permissão só para aquele site,
  e desmarcar remove a permissão. O texto da página é pontuado na memória do
  mesmo jeito e não é guardado nem enviado a lugar algum. Em nenhum outro site
  ela roda sem o seu clique.

Dúvidas: abra uma issue em
https://github.com/isasaade-23/luciola-extension/issues
