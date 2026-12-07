+++
title = "Raspberry Pi 4とミニディスプレイで作るハンディなEmacsマシン"
description = """
Raspberry Pi 4をWaveshareの7.9インチ横長ディスプレイの裏に取り付け、HHKBと組み合わせて持ち運べるEmacs専用機を作りました。デスクトップ環境を入れず、画面全体をEmacsだけで使い、1280×400の細長いディスプレイに最適となるよう調整しました。
"""
date = 2026-12-04

[extra]
social_media_card = "ogp.webp"
local_image = "cover.avif"

[taxonomies]
tags = ["Gadget", "Hardware"]
+++

<!-- textlint-disable -->

{{< image src="cover.avif" alt="Cover" />}}

<!-- textlint-enable -->

<details>
<summary>Table of Contents</summary>

<!-- toc -->

</details>

<!-- more -->

Raspberry Pi 4をWaveshareの7.9インチ横長ディスプレイの裏に取り付け、ハンディなLinux機を作りました。Emacsをインストールしてポメラのようなメモ専用機を目指しましたが、ブラウザやメールも使え、Claude Codeとも会話できる今どきマシンに仕上がりました。

## Pi 4と7.9インチ横長ディスプレイの組み合わせ

使った部品は次のとおりです。

| 部品 | 型番・仕様 |
|---|---|
| 本体 | Raspberry Pi 4 Model B（4GB） |
| ディスプレイ | [Waveshare 7.9inch DSI LCD（400×1280、IPS、静電容量式タッチ](https://link.amazon/B00aubyXR)） |
| キーボード | HHKB Professional HYBRID（Bluetooth接続） |
| ストレージ | SanDisk Extreme microSDXC UHS-I 64GB |
| 電源 | USB-C 5V/3A（ACアダプタかモバイルバッテリー） |

Emacsを起動する程度なので、Raspberry Pi 5でなくPi 4にしました。

[Waveshareの7.9インチDSI LCD](https://link.amazon/B00aubyXR)は、400×1280の縦長のパネルです。これを横向きにして、1280×400の横長の画面として使います。

持ち運びやすさを優先して、Piはディスプレイ基板の裏に重ねてネジで留めました。Piを重ねると、基板の金色のポゴピン（バネ式のピン）がPiのGPIOヘッダの裏側に当たり、ディスプレイの電源とタッチパネル用のI2CをPiから受け取ります。Piとディスプレイをつなぐのは、付属の4cmのリボンケーブル1本だけです。

<!-- textlint-disable -->

{{< image src="display-board.avif" alt="ディスプレイ基板の裏面。左端の縦長の白いコネクタがDSIの差し込み口、その上の金色の2×2のピンがポゴピン" caption="ディスプレイ基板の裏面。左端の白いコネクタがDSIの差し込み口、左上の金色のピンがポゴピン" />}}

<!-- textlint-enable -->

4cmのリボンケーブルは、両端で端子のある面が逆になっています。ケーブルをU字に曲げてつなぐと、Pi側とディスプレイ側の両方の差し込み口で端子の向きが自然に合います。

<!-- textlint-disable -->

{{< image src="pi-on-display-back.avif" alt="ディスプレイ基板の裏に重ねてネジで留めたRaspberry Pi 4。右側にU字に曲げたリボンケーブルが見える" caption="ディスプレイ基板の裏に重ねたPi 4。右側のオレンジ色の帯がU字に曲げたリボンケーブル、金色の柱が基板を保護するために立てたポール" />}}

<!-- textlint-enable -->

ディスプレイの電源はPiから供給されるので、Pi 4には5V/3Aの電源を使います。モバイルバッテリーでも動くことを確かめました。画面の回転は、Pi本体のUSB-C給電端子が上側になる向きです。給電ケーブルが下に出るとディスプレイを立てて置けないためです。

残念ながらこのディスプレイに合ったケースは販売されていません。有志のboomsekleckiさんが専用ケースの3DモデルをCults3Dで配布していたので、ダウンロードして国内の3D印刷業者に依頼してみましたが、厚みが印刷業者の規格に足りずNGでした。手持ちのポールが合いそうだったので、基板保護のために適当にディスプレイの基板に3本立ててみました。4本目はUSBと干渉するため諦めました。

## ログインするとEmacsが全画面で立ち上がる仕組み

<!-- textlint-disable -->

{% <admonition type="info" title="EXWMとは"> %}
[EXWM](https://github.com/emacs-exwm/exwm)は、Emacsをウィンドウマネージャとして動かすパッケージです。ChromiumなどのXのアプリのウィンドウも、Emacsのバッファとして表示されます。
{% </admonition> %}

<!-- textlint-enable -->

OSには、デスクトップ環境の入っていないRaspberry Pi OS Lite（64-bit、Debian 13 Trixieベース）を選びました。不要なサービスは立ち上げない方針で、cronや、起動時にネットワークの接続を待つNetworkManager-wait-online、初回の起動で役目を終えるcloud-initを止めました。

Linuxのコンソール（文字だけの画面）では日本語を表示できないため、Emacsを動かす画面としてX11を入れました。入れたのは、Xサーバー本体と入力の処理、`startx`による起動、画面を回転する`xrandr`だけの最小限の構成です。

EmacsはDebian 13に入っているEmacs 30.1のLucid版にしました。GTK版はXサーバーとの接続が切れるとEmacsも終了するという既知の問題があり、Emacs自体がウィンドウマネージャになるこの構成では避けたかったためです。

EXWMは最初Debianのパッケージ（`elpa-exwm`）で入れましたが、Emacsのパッケージをまとめて更新する`package-upgrade-all`がDebianの版を消せずに止まったため、GNU ELPAの版に切り替えました。

ディスプレイの前でログインしてからEmacsが立ち上がるまでは、2つの設定ファイルでつないでいます。ログイン時に読まれる`~/.bash_profile`で、ディスプレイのコンソール（tty1）でログインしたときだけ`startx`を実行します。SSHでログインしたときはXを起動しません。

```bash,name=~/.bash_profile
[ -f ~/.profile ] && . ~/.profile
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then
  exec startx
fi
```

`startx`は、Xの起動時に`~/.xinitrc`を実行します。ここで画面を横向きにし、タッチの座標も回転させてからEmacsを起動します。

```bash,name=~/.xinitrc
xrandr --output DSI-1 --rotate right
# タッチの座標も画面に合わせて右に 90° 回す
xinput set-prop "pointer:10-0014 Goodix Capacitive TouchScreen" "Coordinate Transformation Matrix" 0 1 0 -1 0 1 0 0 1
# systemd で動いている ssh-agent を、Emacs から使えるようにする
export SSH_AUTH_SOCK="$XDG_RUNTIME_DIR/openssh_agent"
# しばらく操作しないとマウスカーソルを隠す。タッチで操作したときはカーソルを出さない
unclutter --hide-on-touch &
exec emacs
```

`xrandr`で画面を回転しても、タッチの座標は回りません。タップした位置にカーソルは動くものの、指を左右に動かすと上下にスクロールしてしまいます。`xinput`でタッチの座標を右に90°回す変換を入れると直りました。キーボードで操作していると、タッチしたあとのマウスカーソルが画面に残るので、`unclutter`で隠しています。

`startx`と`emacs`を`exec`で起動しているので、Emacsを`C-x C-c`で終了するとXも終わり、そのままログアウトしてログイン画面に戻ります。

アプリの起動もEmacsから行います。EXWMでは、どのアプリを選んでいてもEmacsが受け取るキーを登録できます。HHKBの◇キーがSuperキーとして働くので、Superとの組み合わせに割り当てました。

- `s-&`: コマンドを入力してアプリを起動する（`chromium`でChromiumが起動する）
- `s-0`〜`s-9`、`s-w`: ワークスペースを切り替える（ワークスペースは4つ）
- `s-p`: 画面全体のスクリーンショットを撮る
- `s-r`: すべてのキーをアプリに送るモードから、通常のモードに戻す

アプリのバッファでは、`C-b` `C-f` `C-p` `C-n`を矢印キーに、`C-a` `C-e`をHome・Endに置き換えて送るので、ChromiumのテキストボックスでもEmacsのキーで移動できます。アプリを終えるには、アプリのバッファを`C-x k`で消します。

## Piに移したEmacsの設定

Emacsの設定は、Macの設定（「[AI時代のEmacs設定術](@/blog/2026/10/emacs-init-el/_index.md)」で紹介したもの）から、節ごとに必要なものを選んで移しました。Piではプログラミングをほとんどしないので、tree-sitterやLSPの設定は外しています。macOS専用の日本語入力の切り替えや、使っていないgptelも移していません。

フォントはMacと同じく、英数字にBerkeley Mono、日本語に更紗ゴシック（Sarasa Term J）、アイコンにSymbols Nerd Font Monoを使います。絵文字は、Apple Color Emojiの代わりにNoto Color Emojiを使います。文字の大きさを`:height 120`にすると、半角は10ピクセル幅になります。Macで使っている1.2倍のままだと、更紗ゴシックの全角が19ピクセルに丸められ、半角2文字分に1ピクセル足りませんでした。1.25倍にするとちょうど20ピクセルになり、表の縦線がそろいます。アイコンも1.25倍にしています。

日本語入力は[DDSKK](https://github.com/skk-dev/ddskk)です。Emacsの中でしか使えませんが、このシステムはEmacsで閉じているので問題ありません。Debianのパッケージ（ddskk 17.1）を入れました。

起動すると、Emacs上の[Dashboard](https://github.com/emacs-dashboard/dashboard)が表示されます。ここに、今日の日誌、Org Roam、howm、メール（Mew）、RSS（elfeed）、ターミナルを開くボタンを並べ、大文字1キーで開けるようにしました。

テーマは[tokyo-night](https://github.com/bbatsov/tokyo-night-emacs)にしました。[circadian](https://github.com/guidoschmidt/circadian.el)で、東京の日の出から日の入りまでは明るいtokyo-night-day、日の入り後は暗いtokyo-night-moonに切り替えます。

Pi本体の状態の表示と電源の操作は、Emacs Lispで関数を書き、Emacsでできるようにしました。

モードラインの右端には、電源の状態を稲妻のアイコンで出します。10秒ごとに`vcgencmd get_throttled`（Piのファームウェアに電圧不足などの状態を問い合わせるコマンド）で調べ、問題がなければ灰色、起動してから一度でも電圧不足が起きると赤、状態を調べられないときは黄色になります。

```elisp,name=init.el
;; 電源の状態をモードラインに稲妻のアイコンで出す。
;;   起動してから一度でも電圧不足が起きたら赤、調べられなければ黄色、問題なければ目立たない色。
;;   vcgencmd get_throttled の 16 ビット目が「起動してから電圧不足が起きた」
(defvar my/pi-power-status ""
  "モードラインに出す電源のアイコン。")
(put 'my/pi-power-status 'risky-local-variable t) ; アイコンの色を表示に反映させる

(defun my/pi-power-update ()
  "電源の状態を調べて、モードラインのアイコンを更新する。"
  (require 'nerd-icons)
  (let* ((out (ignore-errors (car (process-lines "vcgencmd" "get_throttled"))))
         (val (and out
                   (string-match "0x\\([[:xdigit:]]+\\)" out)
                   (string-to-number (match-string 1 out) 16)))
         (face (cond ((null val) 'warning)
                     ((/= 0 (logand val #x10000)) 'error)
                     (t 'shadow))))
    (setq my/pi-power-status
          (concat " " (nerd-icons-mdicon "nf-md-flash" :face face)))
    (force-mode-line-update t)))

;; global-mode-string は doom-modeline が右端に出す
(add-to-list 'global-mode-string 'my/pi-power-status t)
(run-at-time 0 10 #'my/pi-power-update) ; 10 秒ごとに調べる
```

電源を切るときは`M-x my/poweroff`、再起動するときは`M-x my/reboot`と、自作の関数を呼びます。どちらも保存していないバッファを確かめ、本当に実行するかを聞いてから、OSの`systemctl`コマンドで電源を切るか再起動します。

```elisp,name=init.el
(defun my/pi-systemctl (action prompt)
  "保存していないバッファを確かめ、PROMPT で確認してから systemctl ACTION を実行する。"
  (save-some-buffers)
  (when (yes-or-no-p prompt)
    (call-process "systemctl" nil 0 nil action)))

(defun my/poweroff ()
  "保存していないバッファを確かめてから、Pi の電源を切る。"
  (interactive)
  (my/pi-systemctl "poweroff" "Power off? "))

(defun my/reboot ()
  "保存していないバッファを確かめてから、Pi を再起動する。"
  (interactive)
  (my/pi-systemctl "reboot" "Reboot? "))
```

OrgとhowmのファイルはGitHubのリポジトリで管理しているので、Piにもcloneして共有しています。GitHubに接続するSSHの鍵は、Macのものをコピーせず、Piで新しく作りました。Piは持ち歩く端末で、microSDカードは暗号化していません。なくしたときに、Piの鍵だけをGitHubから削除すれば済むようにするためです。

Claude Codeは、[agent-shell](https://github.com/xenodium/agent-shell)を使ってEmacsのバッファから会話できるようにしました。Claude CodeをACP（Agent Client Protocol）でつなぐclaude-agent-acpはNode.js 22以上を求めるため、DebianのNode.js 20ではなく、NodeSourceのリポジトリからNode.js 24を入れています。

## まとめ

Raspberry Pi 4と7.9インチの横長ディスプレイを重ねて4cmのケーブル1本でつないだこの機械は、キーボードとモバイルバッテリーがあればどこでも動きます。メモ、メール、RSS、Claude Codeとの会話などMacで普段Emacsでしている作業を、この小さな画面の中でもそのまま続けられます。


ミニマムなEmacs専用のLinux機が出来上がりました。

<!-- author-approved: 三点リーダは2つ重ねるのが日本語の標準 -->
<!-- textlint-disable -->

……はずでした。

<!-- textlint-enable -->

基板は剥き出しで、厚みもかなり出ています。欲張って容量を増やしたモバイルバッテリーは重く、キーボードもHHKB Hybridなのでそれなりにかさばります。

うぅ、MacBook Proを持ち歩いたほうがスマートではないかという考えが頭をかすめますが、ご機嫌なEmacsマシンを毎日楽しんでいます。

