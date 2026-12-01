// Pad 0 plays the first sound file, pad 1 the drums, pad 11 stops everything.
touchkit.setVolume(60)
touchkit.onPad(TouchKitPad.P0, TouchKitPadEvent.Pressed, function () {
    touchkit.playNumber(0)
    basic.showNumber(0)
})
touchkit.onPad(TouchKitPad.P1, TouchKitPadEvent.Pressed, function () {
    touchkit.playName("drums")
})
touchkit.onPad(TouchKitPad.P1, TouchKitPadEvent.Released, function () {
    touchkit.stopName("drums.wav")
})
touchkit.onPad(TouchKitPad.P11, TouchKitPadEvent.Pressed, function () {
    touchkit.stopAll()
})
input.onButtonEvent(Button.A, input.buttonEventClick(), function () {
    basic.showString(touchkit.soundFileName(0))
})
input.onButtonEvent(Button.B, input.buttonEventClick(), function () {
    touchkit.setPadsPlaySounds(true)
})
basic.forever(function () {
    if (!touchkit.isConnected()) {
        basic.showIcon(IconNames.No)
    } else if (touchkit.isTouched(TouchKitPad.P5) || touchkit.anyPlaying()) {
        basic.showIcon(IconNames.EighthNote)
    } else {
        basic.clearScreen()
    }
    basic.pause(100)
})
