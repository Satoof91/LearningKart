@echo off
rem Builds one animal in Blender (headless) and a 2x2 preview sheet.  usage: tools\models\make.cmd lion
setlocal
set HERE=%~dp0
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P "%HERE%%1.py" 2>&1 | findstr /C:"MODEL" /C:"Error" /C:"Traceback" /C:"line "
set FF=C:\Users\mu6a_\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe
"%FF%" -y -loglevel error -i "%HERE%preview\%1_front.png" -i "%HERE%preview\%1_left.png" -i "%HERE%preview\%1_three-quarter.png" -i "%HERE%preview\%1_back.png" -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack" "%HERE%preview\%1_sheet.png"
