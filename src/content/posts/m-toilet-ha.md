---
title: "让智能马桶接入 Home Assistant：用一块 ESP32 实现蓝牙遥控"
date: 2026-12-14
category: "智能家居"
excerpt: "手机小程序能连上，换成 ESP32 却连续超时。把网关从电脑旁挪到浴室附近后，我终于看见了 FFA0/FFA1 W。这里记录从找地址到做成 Home 卡片的过程，附两份 YAML 模板。"
cover: "/assets/posts/toilet/cover.svg"
featured: true
---

我想给 Home Assistant 的浴室区域加四个按钮：夜灯、翻盖、冲水和停止。家里这台零度智能马桶已经能用手机小程序遥控，我就拿出一块闲置的 ESP32，让它留在蓝牙能收到信号的地方，替手机做这段连接。整个过程没拆马桶，也没碰机身电路。

最花时间的环节是等蓝牙连上。有一次，连续三次检测的结果是**超时、成功、超时**。中间那次返回的 `FFA0/FFA1 W`，才让我确认找到了支持写入的特征。

> **做到哪一步了？** 我已完成网关刷写、HA 接入、蓝牙特征检测，并看到过写入成功回执。四个按钮对应的现场动作还没有逐项核实，也没有盖板、夜灯或着座状态回读。下文的图是根据实物和配置绘制的示意图，信号数据来自实测。

## 先看最后这张卡

我把遥控放在 Home 页的「卫浴 · 走廊」下面。家里有两个卫生间，点进户型图上的「浴室」也能找到它。家里的版本还可以从卡片标题进入单独的检测页。为了方便复用，我把检测和控制合并到下面这张原生卡片里，不用安装额外的前端插件。

![单卡模板的界面示意，三个读数、四个遥控按钮和单独的蓝牙检测按钮](/assets/posts/toilet/panel.svg)

**下载示例**　[ESPHome 网关配置 gateway.yaml](/assets/posts/toilet/gateway.yaml)　·　[Home Assistant 卡片 card.yaml](/assets/posts/toilet/card.yaml)

浏览器若直接展示 YAML，可以另存为文件。两份配置需要分别修改设备地址、网络密钥和实体 ID。只在自己管理且已核对控制协议的设备上用这套模板；其他型号即使能连通，也可能使用不同的指令。

## 一块开发板，两段无线连接

![Home Assistant 经 Wi-Fi 连接 ESP32，网关经 BLE 与智能马桶通信](/assets/posts/toilet/link.svg)

第一段走家里的 Wi-Fi。Home Assistant 通过 [ESPHome 原生集成](https://www.home-assistant.io/integrations/esphome/)发现网关提供的按钮和传感器。第二段才用低功耗蓝牙（BLE）。我把连接、写入和断开的流程放在 ESP32 上，HA 服务器可以继续留在原来的位置。

我的板子搭载 ESP-WROOM-32 模组，串口读到 ESP32-D0WD-V3、4 MiB 闪存，USB 转串口芯片是 CH340C。在 ESPHome 中选 `esp32dev` 和 ESP-IDF。照片里那块扩展底座只用来固定开发板，**无需给 GPIO 接线**。

![ESP32 开发板的天线、无线模组、串口芯片和 USB-C 数据口位置示意](/assets/posts/toilet/board.svg)

准备一条能传数据的 USB 线，插开发板本体的接口。挑一个干燥、远离水花、能同时收到 Wi-Fi 和蓝牙的位置。建议先在设备附近调通，再决定固定位置。

## 找到自己的设备地址

1. 在原厂小程序「微遥控」里连接自己的马桶，记录设备显示的蓝牙地址。先重连一次，看地址有没有变化。
2. 退出小程序并断开手机与马桶的蓝牙连接，减少其他客户端占用连接的可能。
3. 把刚才记下的地址填入 ESPHome 的 `secrets.yaml`。网关自身的 Wi-Fi 地址和马桶的蓝牙地址要分清。这个配置依赖稳定的蓝牙地址，如果每次都变，先停在这里核对。

我在配置中用了两处 `!secret toilet_mac`。一处给 [BLE RSSI 传感器](https://esphome.io/components/sensor/ble_rssi/)听广播，另一处给 [BLE Client](https://esphome.io/components/ble_client/)发起连接。共用同一个值可以避免听见了 A，却一直连 B。

## 刷写 ESPHome 网关

这份配置基于我使用的 ESPHome Device Builder 2026.4.5。里面有自定义 C++ 逻辑，换版本后先在本机验证配置并编译。使用有旧固件的板子前先备份。

**新建节点。** 在 Device Builder 创建普通 ESP32 设备。打开配置编辑器，保留向导生成的网络、API 加密和 OTA 设置。把下载文件中从 `esp32_ble_tracker:` 开始的内容追加到末尾，检查没有重复的顶层键。此时只需另加 `toilet_mac`。

**如果整份替换**，则要在 ESPHome 的 `secrets.yaml` 中提供下面五项。已有同名项就复用或改名，不要把尖括号里的占位符直接拿去编译。API 密钥可用新建节点向导生成的加密密钥。

```yaml
wifi_ssid: "<家里的 Wi-Fi 名称>"
wifi_password: "<Wi-Fi 密码>"
toilet_api_key: "<向导生成的 API 加密密钥>"
toilet_ota_password: "<你自己的 OTA 密码>"
toilet_mac: "<自己的六组十六进制蓝牙地址，用冒号分隔>"
```

先验证配置、编译，再通过 USB 串口安装。Windows 上我看到的端口叫 USB-SERIAL CH340，端口号因电脑而异。首次启动成功后，在 HA 的「设置 → 设备与服务」里添加或确认 ESPHome 集成，按提示填 API 加密密钥。后续我就能从 Device Builder 无线更新了。

我碰到过一次 OTA 找不到主机名。核对路由器分配的 IP 和网关确实对应后，使用该地址完成了更新。旧的测试节点和正式节点如果指向同一块板，只保留一个更新入口。

## 先做只读检测

进入网关设备页，检查能否看到广播信号、上次蓝牙检测、遥控结果，以及五个按钮。先只按「检测马桶蓝牙」。这个分支不会发送遥控帧。

![网关检测和控制分支，连接时限 24 秒，提交后等回执最多 4 秒](/assets/posts/toilet/flow.svg)

| 看到的结果 | 我的下一步 |
| --- | --- |
| 没有信号值 | 核对小程序记录的地址，断开手机连接，调整位置。60 秒收不到新广播时旧读数会失效。 |
| 有信号却连接超时 | 把网关靠近设备再试。我的日志出现过 status 133，当时连连接都还没建立，无法判断指令是否正确。 |
| 找不到可写特征 | 停止控制测试，先确认机型、服务和特征是否匹配。 |
| `FFA0/FFA1 W` | 服务 0xFFA0 下的 0xFFA1 支持带响应写入，检测结束后网关会断开。仍要单独确认设备指令格式。 |

![第一次摆位约负 101 到负 95 dBm，移近设备后一度到负 76 dBm](/assets/posts/toilet/signal.svg)

我第一次把板放在电脑旁，信号只有 −101 到 −95 dBm，两次都超时。换位置后一度达到 −76 dBm，仍有失败。这个数值是当时的一次观察，不宜当作通用的连接门槛。要决定是否固定安装，我会看同一位置连续几次检测的表现。

## 把遥控放进 Home

下载上面的 `card.yaml`，在「设置 → 设备与服务 → ESPHome」找到网关，打开每个实体的设置，复制实际的实体 ID。按下表**全局替换**模板中的名字。

| 模板里的示例 ID | 在网关下找这个名字 |
| --- | --- |
| `sensor.example_rssi` | 马桶广播信号 |
| `sensor.example_result` | 遥控结果 |
| `sensor.example_probe_result` | 上次蓝牙检测 |
| `button.example_probe` | 检测马桶蓝牙 |
| `button.example_light` | 01 夜灯 |
| `button.example_lid` | 02 翻盖 |
| `button.example_flush` | 03 冲水 |
| `button.example_stop` | 04 停止 |

按钮的 ID 在 `entity` 和 `tap_action.target.entity_id` 各出现一次，两处都要替换。搜索 `example_`，确认没有遗漏。然后编辑 Home 仪表盘，添加一张「手动」卡片，将修改好的卡片 YAML 粘进去。**只替换这张卡的内容，保留原仪表盘。**

下面是翻盖按钮的配置片段。保存前，确认下面两处示例都已改成你自己的实体。

```yaml
type: button
name: 翻盖
entity: button.example_lid
tap_action:
  action: perform-action
  perform_action: button.press
  target:
    entity_id: button.example_lid
  confirmation:
    text: 请确认盖板周围无人、没有障碍物。现在翻盖吗？
hold_action:
  action: none
double_tap_action:
  action: none
```

我给翻盖和冲水加了[卡片确认弹窗](https://www.home-assistant.io/dashboards/actions/)。这个确认只覆盖当前卡片的点击操作。设备页、其他卡片或自动化仍能直接触发相应按钮。

## 收到回执后，还要到现场看

固件上电时保持空闲。连接和服务发现合计最多等 24 秒，提前断开时在时限内最多重连一次。普通按钮忙时不排队，停止可以取代还没发出去的请求。写入一旦提交，最多等 4 秒，**不会自动重发**。

- **蓝牙已确认写入**：收到了对应特征的 GATT 成功回执。要知道盖板到底动没动，还得现场观察。
- **未收到写入确认**：设备可能已经执行。先看现场，别紧接着再按一次。
- **停止**：也是一条无线请求，可能延迟或失败，已提交的动作无法撤销。需要马上停止时用机身按键。

还有一个容易忽略的细节。这个版本发出的控制帧带有三项初始参数，水温 1、风温 0、座温 0，未同步手机里的设置。它们是否会改变现有档位还需要现场确认。若已核对同款协议，首次尝试应在无人使用、盖板周围无遮挡时从夜灯开始，并核对温度设置。不要把未验证的按钮接入自动化。

对我来说，最实用的改动是把「检测蓝牙」留在了卡片上。下次遇到没反应，我可以先查连接，完全不用拿一次冲水做测试。
