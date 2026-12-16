!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!ifndef BUILD_UNINSTALLER
Var landBoxmp3
Var landUsemp3
Var landBoxflac
Var landUseflac
Var landBoxwav
Var landUsewav
Var landBoxm4a
Var landUsem4a
Var landBoxogg
Var landUseogg
Var landBoxoga
Var landUseoga
!macro customPageAfterChangeDir
 Page custom LandAudioPage LandAudioLeave
Function LandAudioPage
 ${If} ${isUpdated}
  Abort
 ${EndIf}
 !insertmacro MUI_HEADER_TEXT "音频文件关联" "选择哪些文件可以使用听屿音乐打开"
 nsDialogs::Create 1018
 Pop $0
 ${NSD_CreateLabel} 0 0 100% 30u "选中的格式将添加到 Windows 的打开方式。已有默认程序时，请在系统默认应用中选择听屿音乐。"
 Pop $0
 ${NSD_CreateCheckbox} 0% 34u 45% 16u "MP3"
 Pop $landBoxmp3
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "mp3"
 ${If} $0 == ""
  StrCpy $0 1
 ${EndIf}
 ${NSD_SetState} $landBoxmp3 $0
 ${NSD_CreateCheckbox} 48% 34u 45% 16u "FLAC"
 Pop $landBoxflac
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "flac"
 ${If} $0 == ""
  StrCpy $0 1
 ${EndIf}
 ${NSD_SetState} $landBoxflac $0
 ${NSD_CreateCheckbox} 0% 58u 45% 16u "WAV"
 Pop $landBoxwav
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "wav"
 ${If} $0 == ""
  StrCpy $0 0
 ${EndIf}
 ${NSD_SetState} $landBoxwav $0
 ${NSD_CreateCheckbox} 48% 58u 45% 16u "M4A"
 Pop $landBoxm4a
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "m4a"
 ${If} $0 == ""
  StrCpy $0 0
 ${EndIf}
 ${NSD_SetState} $landBoxm4a $0
 ${NSD_CreateCheckbox} 0% 82u 45% 16u "OGG"
 Pop $landBoxogg
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "ogg"
 ${If} $0 == ""
  StrCpy $0 0
 ${EndIf}
 ${NSD_SetState} $landBoxogg $0
 ${NSD_CreateCheckbox} 48% 82u 45% 16u "OGA"
 Pop $landBoxoga
 ReadRegStr $0 SHCTX "Software\ListenLand\Audio" "oga"
 ${If} $0 == ""
  StrCpy $0 0
 ${EndIf}
 ${NSD_SetState} $landBoxoga $0
 nsDialogs::Show
FunctionEnd
Function LandAudioLeave
 ${NSD_GetState} $landBoxmp3 $landUsemp3
 ${NSD_GetState} $landBoxflac $landUseflac
 ${NSD_GetState} $landBoxwav $landUsewav
 ${NSD_GetState} $landBoxm4a $landUsem4a
 ${NSD_GetState} $landBoxogg $landUseogg
 ${NSD_GetState} $landBoxoga $landUseoga
FunctionEnd
!macroend
!endif

!macro landRegister ext value
 ${If} ${value} == ""
  ReadRegStr ${value} SHCTX "Software\ListenLand\Audio" "${ext}"
 ${EndIf}
 ${If} ${value} == "1"
  WriteRegStr SHCTX "Software\Classes\.${ext}\OpenWithProgids" "ListenLand.Audio" ""
  WriteRegStr SHCTX "Software\ListenLand\Capabilities\FileAssociations" ".${ext}" "ListenLand.Audio"
 ${Else}
  DeleteRegValue SHCTX "Software\Classes\.${ext}\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\ListenLand\Capabilities\FileAssociations" ".${ext}"
 ${EndIf}
 WriteRegStr SHCTX "Software\ListenLand\Audio" "${ext}" "${value}"
!macroend
!macro customInstall
 WriteRegStr SHCTX "Software\Classes\ListenLand.Audio" "" "听屿音乐"
 WriteRegStr SHCTX "Software\Classes\ListenLand.Audio\DefaultIcon" "" '"$appExe",0'
 WriteRegStr SHCTX "Software\Classes\ListenLand.Audio\shell\open\command" "" '"$appExe" "%1"'
 WriteRegStr SHCTX "Software\ListenLand\Capabilities" "ApplicationName" "听屿音乐"
 WriteRegStr SHCTX "Software\ListenLand\Capabilities" "ApplicationDescription" "使用听屿播放本地音频"
 WriteRegStr SHCTX "Software\RegisteredApplications" "ListenLand" "Software\ListenLand\Capabilities"
 !insertmacro landRegister mp3 $landUsemp3
 !insertmacro landRegister flac $landUseflac
 !insertmacro landRegister wav $landUsewav
 !insertmacro landRegister m4a $landUsem4a
 !insertmacro landRegister ogg $landUseogg
 !insertmacro landRegister oga $landUseoga
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
!macro customUnInstall
 ${IfNot} ${isUpdated}
  DeleteRegValue SHCTX "Software\Classes\.mp3\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\Classes\.flac\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\Classes\.wav\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\Classes\.m4a\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\Classes\.ogg\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\Classes\.oga\OpenWithProgids" "ListenLand.Audio"
  DeleteRegValue SHCTX "Software\RegisteredApplications" "ListenLand"
  DeleteRegKey SHCTX "Software\Classes\ListenLand.Audio"
  DeleteRegKey SHCTX "Software\ListenLand\Capabilities"
  DeleteRegKey SHCTX "Software\ListenLand\Audio"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
 ${EndIf}
!macroend
