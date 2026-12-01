/**
 * Touch pads of the Calliope TouchKit.
 */
enum TouchKitPad {
    //% block="0"
    P0 = 0,
    //% block="1"
    P1 = 1,
    //% block="2"
    P2 = 2,
    //% block="3"
    P3 = 3,
    //% block="4"
    P4 = 4,
    //% block="5"
    P5 = 5,
    //% block="6"
    P6 = 6,
    //% block="7"
    P7 = 7,
    //% block="8"
    P8 = 8,
    //% block="9"
    P9 = 9,
    //% block="10"
    P10 = 10,
    //% block="11"
    P11 = 11
}

enum TouchKitPadEvent {
    //% block="pressed"
    Pressed = 1,
    //% block="released"
    Released = 2
}

/**
 * Calliope TouchKit: 12 touch pads and a sound player for the .wav files on
 * its SD card. The TouchKit is connected to the Grove port (I2C).
 *
 * Sound files are numbered in alphabetical order, starting at 0:
 * pad 0 belongs to sound file 0, pad 1 to sound file 1, and so on.
 */
//% weight=90 color="#E6332A" icon="" block="TouchKit"
//% groups='["Pads", "Sound files", "Settings"]'
namespace touchkit {
    // Register map, see software/touchkit2/src/i2c_link.h in the firmware.
    const REG_ID = 0x00
    const REG_STATUS = 0x01
    const REG_PLAY = 0x10
    const REG_STOP = 0x11
    const REG_STOP_ALL = 0x12
    const REG_PLAY_NAME = 0x13
    const REG_STOP_NAME = 0x14
    const REG_VOLUME = 0x15
    const REG_AUTOPLAY = 0x16
    const REG_CALIBRATE = 0x17
    const REG_SELECT = 0x18
    const REG_NAME = 0x19
    const REG_PLAYING = 0x1A

    const DEVICE_ID = 0x54
    const NAME_MAX = 31
    const POLL_MS = 20

    // Event sources for control.onEvent; the value is pad + 1 (0 = any).
    const EVENT_PRESSED = 7710
    const EVENT_RELEASED = 7711

    let address = 0x2A
    let started = false
    let touched = 0
    let flags = 0
    let trackCount = 0

    function readReg(reg: number, size: number): Buffer {
        pins.i2cWriteNumber(address, reg, NumberFormat.UInt8LE, true)
        return pins.i2cReadBuffer(address, size, false)
    }

    function writeReg(reg: number, data: Buffer) {
        const buf = pins.createBuffer(1 + (data ? data.length : 0))
        buf[0] = reg
        if (data) buf.write(1, data)
        pins.i2cWriteBuffer(address, buf, false)
    }

    function writeU8(reg: number, value: number) {
        const b = pins.createBuffer(1)
        b[0] = value
        writeReg(reg, b)
    }

    function writeU16(reg: number, value: number) {
        const b = pins.createBuffer(2)
        b.setNumber(NumberFormat.UInt16LE, 0, value)
        writeReg(reg, b)
    }

    function nameBuffer(name: string): Buffer {
        let b = Buffer.fromUTF8(name)
        if (b.length > NAME_MAX) b = b.slice(0, NAME_MAX)
        return b
    }

    function poll() {
        const s = readReg(REG_STATUS, 12)
        if (!s || s.length < 12) return
        const now = s.getNumber(NumberFormat.UInt16LE, 0)
        const pressed = s.getNumber(NumberFormat.UInt16LE, 2)
        const released = s.getNumber(NumberFormat.UInt16LE, 4)
        touched = now
        flags = s[6]
        trackCount = s.getNumber(NumberFormat.UInt16LE, 7)

        for (let pad = 0; pad < 12; pad++) {
            const bit = 1 << pad
            const p = (pressed & bit) != 0
            const r = (released & bit) != 0
            if (!p && !r) continue
            if (p && r && (now & bit)) {
                // Released and touched again since the last read.
                control.raiseEvent(EVENT_RELEASED, pad + 1)
                control.raiseEvent(EVENT_PRESSED, pad + 1)
            } else {
                if (p) control.raiseEvent(EVENT_PRESSED, pad + 1)
                if (r) control.raiseEvent(EVENT_RELEASED, pad + 1)
            }
        }
    }

    // First use: the pads stop toggling songs on their own (the program
    // decides what happens), then the board is polled in the background.
    function start() {
        if (started) return
        started = true
        writeU8(REG_AUTOPLAY, 0)
        control.inBackground(() => {
            while (true) {
                poll()
                basic.pause(POLL_MS)
            }
        })
    }

    /**
     * Run code when a touch pad is pressed or released.
     * @param pad the touch pad, 0 to 11
     * @param event pressed or released
     */
    //% blockId=touchkit_on_pad block="when pad $pad is $event"
    //% pad.defl=TouchKitPad.P0
    //% group="Pads" weight=100
    export function onPad(pad: TouchKitPad, event: TouchKitPadEvent, handler: () => void) {
        start()
        control.onEvent(event == TouchKitPadEvent.Released ? EVENT_RELEASED : EVENT_PRESSED,
            pad + 1, handler)
    }

    /**
     * True while the pad is touched.
     * @param pad the touch pad, 0 to 11
     */
    //% blockId=touchkit_is_touched block="pad $pad is touched"
    //% pad.defl=TouchKitPad.P0
    //% group="Pads" weight=90
    export function isTouched(pad: TouchKitPad): boolean {
        start()
        return (touched & (1 << pad)) != 0
    }

    /**
     * Play a sound file by its number (alphabetical order on the SD card,
     * starting at 0). If it is already playing, it starts again.
     * Up to 4 sound files can play at the same time.
     * @param number the sound file number, eg: 0
     */
    //% blockId=touchkit_play_number block="play sound file number $number"
    //% number.min=0 number.defl=0
    //% group="Sound files" weight=100
    export function playNumber(number: number) {
        start()
        writeU16(REG_PLAY, Math.max(0, number | 0))
    }

    /**
     * Play a sound file by its name, e.g. "drums.wav" or just "drums".
     * Upper and lower case do not matter.
     * @param name the file name, eg: "drums"
     */
    //% blockId=touchkit_play_name block="play sound file $name"
    //% name.defl="drums"
    //% group="Sound files" weight=95
    export function playName(name: string) {
        start()
        writeReg(REG_PLAY_NAME, nameBuffer(name))
    }

    /**
     * Stop a sound file by its number.
     * @param number the sound file number, eg: 0
     */
    //% blockId=touchkit_stop_number block="stop sound file number $number"
    //% number.min=0 number.defl=0
    //% group="Sound files" weight=90
    export function stopNumber(number: number) {
        start()
        writeU16(REG_STOP, Math.max(0, number | 0))
    }

    /**
     * Stop a sound file by its name.
     * @param name the file name, eg: "drums"
     */
    //% blockId=touchkit_stop_name block="stop sound file $name"
    //% name.defl="drums"
    //% group="Sound files" weight=85
    export function stopName(name: string) {
        start()
        writeReg(REG_STOP_NAME, nameBuffer(name))
    }

    /**
     * Stop all sound files.
     */
    //% blockId=touchkit_stop_all block="stop all sound files"
    //% group="Sound files" weight=80
    export function stopAll() {
        start()
        writeReg(REG_STOP_ALL, null)
    }

    /**
     * True while the sound file with this number is playing.
     * @param number the sound file number, eg: 0
     */
    //% blockId=touchkit_is_playing block="sound file number $number is playing"
    //% number.min=0 number.defl=0
    //% group="Sound files" weight=75
    export function isPlaying(number: number): boolean {
        start()
        const b = readReg(REG_PLAYING, 9)
        const n = Math.min(b[0], 4)
        for (let i = 0; i < n; i++) {
            if (b.getNumber(NumberFormat.UInt16LE, 1 + 2 * i) == number) return true
        }
        return false
    }

    /**
     * True while any sound file is playing.
     */
    //% blockId=touchkit_any_playing block="a sound file is playing"
    //% group="Sound files" weight=70
    export function anyPlaying(): boolean {
        start()
        return readReg(REG_PLAYING, 1)[0] > 0
    }

    /**
     * Set the volume of the TouchKit.
     * @param percent the volume from 0 to 100, eg: 60
     */
    //% blockId=touchkit_set_volume block="set TouchKit volume to $percent \\%"
    //% percent.min=0 percent.max=100 percent.defl=60
    //% group="Settings" weight=100
    export function setVolume(percent: number) {
        start()
        percent = Math.max(0, Math.min(100, percent))
        writeU8(REG_VOLUME, Math.round(percent * 255 / 100))
    }

    /**
     * When on, touching pad n starts or stops sound file n by itself,
     * like the TouchKit without a Calliope. Off when your program starts.
     * @param on on or off
     */
    //% blockId=touchkit_set_autoplay block="pads play sound files by themselves $on"
    //% on.shadow="toggleOnOff" on.defl=true
    //% group="Settings" weight=90
    export function setPadsPlaySounds(on: boolean) {
        start()
        writeU8(REG_AUTOPLAY, on ? 1 : 0)
    }

    /**
     * Measure the untouched pads again. Keep your hands off the pads for
     * half a second.
     */
    //% blockId=touchkit_calibrate block="calibrate TouchKit pads"
    //% group="Settings" weight=80 advanced=true
    export function calibrate() {
        start()
        writeReg(REG_CALIBRATE, null)
    }

    /**
     * Number of .wav files on the SD card.
     */
    //% blockId=touchkit_track_count block="number of sound files"
    //% group="Sound files" weight=60 advanced=true
    export function soundFileCount(): number {
        start()
        poll()
        return trackCount
    }

    /**
     * The name of the sound file with this number ("" if there is none).
     * @param number the sound file number, eg: 0
     */
    //% blockId=touchkit_track_name block="name of sound file number $number"
    //% number.min=0 number.defl=0
    //% group="Sound files" weight=55 advanced=true
    export function soundFileName(number: number): string {
        start()
        writeU16(REG_SELECT, Math.max(0, number | 0))
        const b = readReg(REG_NAME, 1 + NAME_MAX)
        const n = Math.min(b[0], NAME_MAX)
        if (n == 0) return ""
        return b.slice(1, n).toString()
    }

    /**
     * True if the TouchKit answers on the Grove port.
     */
    //% blockId=touchkit_connected block="TouchKit is connected"
    //% group="Settings" weight=70 advanced=true
    export function isConnected(): boolean {
        const b = readReg(REG_ID, 2)
        return b[0] == DEVICE_ID
    }

    /**
     * True if the TouchKit has a readable SD card with .wav files.
     */
    //% blockId=touchkit_sd_ready block="TouchKit SD card is ready"
    //% group="Settings" weight=65 advanced=true
    export function sdCardReady(): boolean {
        start()
        poll()
        return (flags & 1) != 0
    }

    /**
     * Change the I2C address, if the TouchKit firmware uses another one.
     * @param addr the 7-bit I2C address, eg: 42
     */
    //% blockId=touchkit_set_address block="set TouchKit I2C address to $addr"
    //% addr.defl=42
    //% group="Settings" weight=10 advanced=true
    export function setAddress(addr: number) {
        address = addr
    }
}
