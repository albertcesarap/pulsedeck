# PulseDeck

> Transforme qualquer celular Android em um **Stream Deck + Painel de Telemetria em Tempo Real** para o seu PC Windows — conectado via **cabo USB**, consumindo o mínimo de RAM, sem precisar instalar nenhum aplicativo no celular e 100% open-source.

*(English summary below)*

---

## Por que usar o PulseDeck?

- **Zero app para instalar no Android:** roda direto no Google Chrome do celular em tela cheia por túnel USB (`adb reverse`).
- **Super leve:** usa cerca de **~60–75 MB de RAM** no total (sem Electron pesado rodando em segundo plano).
- **100% editável em tela (PulseDeck Studio):** mude botões, cores, ícones, arraste para reorganizar, crie quantas bandejas 5×3 quiser e escolha programas do PC em 1 clique — com **Tour Visual na primeira abertura** e aba dedicada de **Guia de Uso**.
- **Seguro por padrão:** escuta exclusivamente em `127.0.0.1` (invisível na rede Wi-Fi/LAN), exige token criptográfico de 256 bits renovado a cada boot, valida cabeçalhos `Host`/`Origin` e aplica política CSP estrita.

---

## Recursos incluídos

1. **Home Bento:**
   - Relógio digital + previsão do tempo da sua cidade (Open-Meteo, editável no Studio).
   - **Tocando Agora** integrado ao Windows (YouTube, YouTube Music, Spotify, Edge/Chrome) com capa do álbum, controles de mídia/volume e **barra de progresso interativa** (arraste para avançar/voltar).
   - 4 cartões de telemetria ao vivo (CPU, GPU, RAM, Ventoinhas/Rede) + 4 **Ações Rápidas** personalizáveis.
2. **Bandejas Personalizáveis (5×3):**
   - Crie quantas abas/bandejas quiser (ex: *Atalhos*, *Trabalho*, *Stream*, *Edição*).
   - Suporta **toque curto** e **toque longo** (2 funções no mesmo botão), além de confirmação de segurança opcional.
   - Seletor nativo de arquivos do Windows que extrai o ícone do `.exe`/`.lnk` automaticamente.
3. **Aba Jogos & Launchers (automática):**
   - Detecta automaticamente jogos instalados na **Steam**, **Epic Games (v1 e v2)**, **Riot Games** e **Xbox / Game Pass**, além de até 11 launchers populares — com capas/ícones em cache local.
4. **Painel "Em Jogo" (Gaming HUD):**
   - Tela dedicada para acompanhar enquanto joga: temperatura e uso de **CPU** e **GPU** com gráficos sparkline, **picos máximos da sessão**, **VRAM**, **RAM**, **Ventoinhas (RPM ou %)**, **Ping (ms)** e **cronômetro de sessão**.
5. **Gerenciador de Processos:**
   - Veja os apps que mais consomem RAM no PC e feche processos pesados direto pelo celular (processos críticos do Windows são protegidos).
6. **Hardware Detalhado + Timer Pomodoro:**
   - Visão completa de CPU, GPU, VRAM, RAM, Disco C:, Rede e temporizador de foco (5m, 15m, 25m, 50m).

---

## Instalação em 1 Clique (Windows 10 / 11)

### Pré-requisitos
- **Windows 10 ou 11**
- **Python 3.10+** ([baixar aqui](https://www.python.org/downloads/) — marque *"Add Python to PATH"*, ou rode `winget install Python.Python.3.12`)
- **Qualquer celular Android** + cabo USB de dados

### Passo a passo
1. Baixe este repositório (botão verde **Code → Download ZIP** e extraia, ou `git clone`).
2. Dê um duplo clique em **`install.bat`**.
3. O instalador automático vai:
   - Criar um ambiente virtual isolado (`.venv`) e instalar as dependências;
   - Baixar o **ADB oficial do Google** (`platform-tools`);
   - Criar o atalho **PulseDeck Studio** na Área de Trabalho e no Menu Iniciar;
   - Perguntar se você quer iniciar com o Windows;
   - Abrir o **PulseDeck Studio** com um **Tour Visual guiado** na primeira execução!

---

## Conectando o Celular Android (faz só 1 vez)

1. No Android, vá em **Configurações → Sobre o telefone** e toque **7 vezes** em **Número da versão** (ou *Versão MIUI/HyperOS*).
2. Volte para **Configurações → Sistema → Opções do desenvolvedor** e ative **Depuração USB**.
3. Conecte o cabo USB no PC. Quando aparecer *"Permitir depuração USB?"*, marque **Sempre permitir deste computador** e toque em **Permitir**.
4. O PulseDeck abrirá automaticamente no navegador do celular!

---

## Opcional: Temperatura da CPU e RPM das Ventoinhas

GPUs **NVIDIA** são detectadas automaticamente via `nvidia-smi`.
Para ver também a **Temperatura da CPU**, **RPM das Ventoinhas** ou GPUs **AMD/Intel**:

1. Instale o aplicativo gratuito e open-source **[LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases)** (ou `winget install LibreHardwareMonitor.LibreHardwareMonitor`).
2. Abra-o como Administrador e ative **Options → Remote Web Server → Run** (porta padrão `8085`).
3. O PulseDeck detecta automaticamente os sensores sem precisar configurar nada!

---

## Segurança e Privacidade

- **Sem exposição na rede:** o servidor HTTP faz bind estrito em `127.0.0.1` (`allow_reuse_address = False`). Nenhum outro dispositivo no Wi-Fi consegue enxergar ou acessar o PulseDeck.
- **Autenticação por boot:** um token aleatório de 256 bits (`secrets.token_hex(32)`) é gerado a cada execução e verificado com `hmac.compare_digest`.
- **Anti-CSRF / Anti-DNS-Rebinding:** validação estrita dos cabeçalhos `Host` e `Origin`, além de `Content-Security-Policy` e `X-Frame-Options: DENY`.
- **Configurações do usuário fora do código:** suas personalizações ficam salvas em `%APPDATA%\PulseDeck\config.json`.

---

## English Summary

**PulseDeck** turns any Android phone into a lightweight, USB-connected **Stream Deck & Live Hardware Telemetry HUD** for Windows 10/11 — with no Android app required (runs in Chrome via `adb reverse`), ~60–75 MB RAM usage, a full visual editor (**PulseDeck Studio**) with a first-run guided tour and built-in **Usage Guide**, automatic Steam/Epic/Riot/Xbox game detection, interactive media scrubbing, Process Killer, and strict `127.0.0.1`-only loopback security.

**Quick Start:** Install Python 3.10+, run `install.bat`, enable Android USB Debugging, and plug in your phone. Optional CPU temps & fan RPMs are supported via LibreHardwareMonitor (`Options → Remote Web Server → Run`).

---

## Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
