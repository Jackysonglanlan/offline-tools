#!/usr/bin/env bash


################
#
################

# WARNING: - 是打开，+ 是关闭
shopt -s expand_aliases # alias 在脚本中生效
set -euo pipefail       # e: 有错误及时退出 u: 使用未设置的变量时报警 o pipefail: pipeline 中出错时退出
# set +o posix          # 关闭 posix 的兼容检查，以便使用不兼容 posix 的语法，比如 <() 和 >()
# set -x                # 打印出所有实际执行的命令和参数
# set -v                # 当命令进行读取时显示输入
# set -f                # 禁止扩展 '*' 号(要恢复使用 +f)
trap "echo 'error: Script failed: see failed command above'" ERR

#exit_hook(){
#  echo "exit_hook"
#}
#trap exit_hook EXIT


################
##### Tips #####
################




####################
###### global ######
####################

BASH_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &> /dev/null && pwd)
# BASH_DIR="${BASH_SOURCE%/*}"
if [[ ! -d "$BASH_DIR" ]]; then BASH_DIR="$PWD"; fi

. "$DEVOPS_ROOT/scripts/libs/m-formatter.sh"
use_red_green_echo "ebook-reader dev"

################
### private ####
################




################
#### public ####
################

# 下载 UI component webawesome
#
# 因为 webawesome 有很多文件，对于一个 build-free 项目，因为不能 bundle，所以只能全部保留。
# 但我又不想把这些文件加入 git，所以有了这个 function。下载一次即可。
download_assets() {
  mkdir -p tmp
  (
    cd tmp
    npm pack @awesome.me/webawesome@3.16.0
    tar -zxf ./awesome.me-webawesome-3.16.0.tgz
    mv package/dist-cdn ../ui-component
  )
  rm -rf ui-component/{skills,translations}
  rm -rf tmp
}

################
##### main #####
################

$1 ${@:2}
