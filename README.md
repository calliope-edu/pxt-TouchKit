# TouchKit

MakeCode extension for the **Calliope TouchKit**: 12 touch pads and a sound
player for the `.wav` files on its SD card. Connect the TouchKit to the
Calliope mini's **Grove port**. The two talk over I2C (address `0x2A`).

## Use it in MakeCode

Open [makecode.calliope.cc](https://makecode.calliope.cc), go to
**Extensions** and paste `https://github.com/calliope-edu/pxt-TouchKit`.

## Sound files

The TouchKit plays the `.wav` files in the root folder of its SD card. They
are numbered in alphabetical order, **starting at 0**: pad 0 belongs to file
0, pad 1 to file 1, and so on. Name them e.g. `00_drums.wav`, `01_bass.wav`
to control the order. Up to 4 files can play at the same time.

## Blocks

### Pads

```blocks
touchkit.onPad(TouchKitPad.P0, TouchKitPadEvent.Pressed, function () {
    touchkit.playNumber(0)
})
touchkit.onPad(TouchKitPad.P0, TouchKitPadEvent.Released, function () {
    touchkit.stopNumber(0)
})
basic.forever(function () {
    if (touchkit.isTouched(TouchKitPad.P5)) {
        basic.showIcon(IconNames.Heart)
    } else {
        basic.clearScreen()
    }
})
```

As soon as your program uses a TouchKit block, the pads **stop playing sound
files by themselves**: your program decides what happens. To get the
standalone behaviour back (pad n starts and stops file n), use:

```blocks
touchkit.setPadsPlaySounds(true)
```

### Sound files

```blocks
touchkit.playNumber(0)
touchkit.playName("drums")
touchkit.stopNumber(0)
touchkit.stopName("drums.wav")
touchkit.stopAll()
```

`play` starts a file from the beginning, also if it is already playing.
Names are not case-sensitive and `.wav` can be left out.

### Settings

```blocks
touchkit.setVolume(60)
```

More blocks (number and names of the files, calibrating the pads, checking
the connection and the SD card, I2C address) are under **more**.

## I2C protocol

The TouchKit firmware is in
[touchMusic/software/touchkit2](https://github.com/calliope-edu/touchMusic);
its `src/i2c_link.h` documents every register.

## Supported targets

* for PXT/calliopemini

## License

MIT
