; The game used to be called Houston Kart Sim, and such an install is upgraded in its old folder. The old version's
; updater (and any taskbar pin) starts "Houston Kart Sim.exe" there, so keep that name as a hard link: no extra disk space.
!macro customInstall
  StrCpy $0 $INSTDIR "" -16
  ${if} $0 == "houston-kart-sim"
    System::Call 'kernel32::CreateHardLink(t "$INSTDIR\Houston Kart Sim.exe", t "$INSTDIR\${APP_EXECUTABLE_FILENAME}", p 0) i .r0'
  ${endIf}
!macroend
