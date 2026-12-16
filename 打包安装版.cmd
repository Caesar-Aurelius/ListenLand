@echo off
chcp 65001 >nul
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
if not defined RELEASE_TAG set "RELEASE_TAG=v0.0.0"
if not defined RUNTIME_DIR if exist "work\runtime\any-listen.exe" set "RUNTIME_DIR=%CD%\work\runtime"
if not defined RUNTIME_DIR set "RUNTIME_DIR=E:\Music\any-listen"
set "ELECTRON_BUILDER_CACHE=%CD%\work\builder-cache"
set "CSC_IDENTITY_AUTO_DISCOVERY=false"
for %%I in ("..\听屿音乐安装包.exe") do set "SETUP_OUT=%%~fI"
echo 正在生成听屿音乐 Windows x64 安装包 %RELEASE_TAG% ...
if not exist "%RUNTIME_DIR%\resources\app.asar" (
  echo 找不到 Any Listen 底包，请检查 RUNTIME_DIR。
  goto failed
)
if not exist "original\any-reference\LICENSE" (
  echo 缺少 original\any-reference 上游源码。
  goto failed
)
if not exist "node_modules\@electron\asar\package.json" (
  call npm ci --ignore-scripts
  if errorlevel 1 goto failed
)
if not exist "release\node_modules\electron-builder\package.json" (
  call npm ci --prefix release --ignore-scripts
  if errorlevel 1 goto failed
)
node desktop-plus/build.cjs --installed
if errorlevel 1 goto failed
node release/verify.cjs
if errorlevel 1 goto failed
node -e "const fs=require('node:fs'),dir='work/release/',info=JSON.parse(fs.readFileSync(dir+'latest.yml')),out=process.env.SETUP_OUT,tmp=out+'.'+process.pid+'.tmp';fs.copyFileSync(dir+info.path,tmp,fs.constants.COPYFILE_EXCL);try{if(require('node:crypto').createHash('sha512').update(fs.readFileSync(tmp)).digest('base64')!==info.sha512)throw Error('SHA512 mismatch');fs.renameSync(tmp,out)}finally{fs.rmSync(tmp,{force:true})}"
if errorlevel 1 goto failed
echo 打包完成 "%SETUP_OUT%"
popd
if /i not "%~1"=="--silent" pause
exit /b 0
:failed
echo 打包失败，请检查上方错误和安装包是否被占用。
popd
if /i not "%~1"=="--silent" pause
exit /b 1
