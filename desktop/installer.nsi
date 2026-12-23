Unicode True
Name "دفتر الصيدلية"
OutFile "/home/hatch/workspace/your_files/PharmacyLedger-Setup-1.2.10.exe"
InstallDir "$LOCALAPPDATA\Programs\PharmacyLedger"
InstallDirRegKey HKCU "Software\PharmacyLedger" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "1.2.10.0"
VIAddVersionKey "ProductName" "دفتر الصيدلية"
VIAddVersionKey "FileDescription" "دفتر الصيدلية — مثبت"
VIAddVersionKey "FileVersion" "1.2.10"
VIAddVersionKey "ProductVersion" "1.2.10"
VIAddVersionKey "CompanyName" "Sherif Ashraf"
!include "MUI2.nsh"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\PharmacyLedger.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Arabic"
!insertmacro MUI_LANGUAGE "English"
Section "Install"
  SetOutPath "$INSTDIR"
  File /r "build-app\*.*"
  WriteUninstaller "$INSTDIR\Uninstall PharmacyLedger.exe"
  WriteRegStr HKCU "Software\PharmacyLedger" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "DisplayName" "دفتر الصيدلية"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "DisplayVersion" "1.2.10"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "Publisher" "Sherif Ashraf"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "DisplayIcon" "$INSTDIR\PharmacyLedger.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger" "UninstallString" '"$INSTDIR\Uninstall PharmacyLedger.exe"'
  CreateShortcut "$DESKTOP\دفتر الصيدلية.lnk" "$INSTDIR\PharmacyLedger.exe" "" "$INSTDIR\PharmacyLedger.exe"
  CreateDirectory "$SMPROGRAMS\دفتر الصيدلية"
  CreateShortcut "$SMPROGRAMS\دفتر الصيدلية\دفتر الصيدلية.lnk" "$INSTDIR\PharmacyLedger.exe" "" "$INSTDIR\PharmacyLedger.exe"
  CreateShortcut "$SMPROGRAMS\دفتر الصيدلية\إلغاء التثبيت.lnk" "$INSTDIR\Uninstall PharmacyLedger.exe"
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\دفتر الصيدلية.lnk"
  RMDir /r "$SMPROGRAMS\دفتر الصيدلية"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PharmacyLedger"
  DeleteRegKey HKCU "Software\PharmacyLedger"
SectionEnd
