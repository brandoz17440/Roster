#!/bin/bash
# Photographs the app on a simulated iPhone: the App Store pictures, the widgets and the paid styles.
set -u
DEV=$1; APP=$2; OUT=/tmp/vigilia; ID=io.github.brandoz17440.vigilia; mkdir -p $OUT
xcrun simctl status_bar "$DEV" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl uninstall "$DEV" $ID; xcrun simctl install "$DEV" "$APP" || exit 1
FILE='{"app":"vigilia","kind":"roster","version":1,"exported":"2027-01-02T00:00:00Z","person":"Riley","types":[{"id":"x","name":"Day","label":"D","color":"#2563c9","start":"06:00","len":12}],"patterns":[{"start":"2026-12-01","slots":["x","x","x","x","off","off","off","off"]}],"overrides":{}}'
shot() { local n=$1 s=$2; shift 2; xcrun simctl terminate "$DEV" $ID 2>/dev/null; xcrun simctl launch "$DEV" $ID "$@" >/dev/null || exit 1; sleep "$s"; xcrun simctl io "$DEV" screenshot --type=png "$OUT/$n.png" 2>/dev/null; }
shot warm 12 -fresh
shot store-1-calendar 6 -fresh -demo one
shot store-2-compare 6 -fresh -demo two -withplus -hash compare
shot store-3-picture 9 -fresh -demo one -js "0;document.getElementById('share-picture').click();"
shot store-4-leave 9 -fresh -demo two -withplus -js "0;document.querySelector('.leaves').closest('.card').scrollIntoView({block:'start'});window.scrollBy(0,-130);"
shot store-5-look 6 -fresh -demo two -withplus -hash look -lookjson '{"theme":"evening","shape":"round"}'
shot store-6-photo 6 -fresh -demo two -withplus -withphoto -lookjson '{"theme":"midnight","photo":true,"blur":3,"dim":35,"shape":"round"}' -uijson '{"theme":"dark"}'
shot look-minimal 6 -fresh -demo two -withplus -lookjson '{"theme":"gum","shape":"minimal","font":"rounded"}'
shot look-serif 6 -fresh -demo two -withplus -lookjson '{"theme":"cockcrow","font":"serif","size":"tall"}'
shot look-mono 6 -fresh -demo two -withplus -lookjson '{"theme":"ink","font":"mono","shape":"square","size":"compact"}' -uijson '{"theme":"dark"}'
shot setup 6 -fresh -demo two -withplus -hash setup
shot widgets 5 -widgets
xcrun simctl ui "$DEV" appearance dark; shot widgets-dark 5 -widgets; shot dark 6 -fresh -demo one; xcrun simctl ui "$DEV" appearance light
# every popup, to see that its buttons are there
pop() { shot "popup-$1" 8 -fresh -demo two "${@:3}" -js "0;${2/FILE/JSON.stringify($FILE)}"; }
pop day "document.querySelector('.grid [data-action=day]:nth-child(9)').click();"
pop type "document.querySelector('[data-action=add-type],[data-action=edit-type]')?.click();" -withplus -hash setup
pop pattern "document.querySelector('[data-action=add-pattern]').click();setTimeout(()=>{for(let i=0;i<6;i++)document.querySelectorAll('.palette button')[i>>1].click()},600);" -hash setup
pop share "document.querySelector('[data-action=share-open]')?.click();" -withplus -hash setup
pop file-free "Vigilia.file(FILE);"
pop file-plus "Vigilia.file(FILE);" -withplus
# a roster file opened from outside the app
printf '%s' "$FILE" > "/tmp/Riley roster.vigilia"
shot x 5 -fresh -demo one; C=$(xcrun simctl get_app_container "$DEV" $ID data); cp "/tmp/Riley roster.vigilia" "$C/Documents/r.vigilia" 2>/dev/null || { mkdir -p "$C/Documents"; cp "/tmp/Riley roster.vigilia" "$C/Documents/r.vigilia"; }
xcrun simctl openurl "$DEV" "file://$C/Documents/r.vigilia"; sleep 9; xcrun simctl io "$DEV" screenshot --type=png $OUT/opened-file.png 2>/dev/null
rm -f $OUT/warm.png $OUT/x.png
