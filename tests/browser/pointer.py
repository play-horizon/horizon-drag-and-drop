"""Moves the real pointer of the X screen in DISPLAY, and its windows, for the browser tests.

A drag between two windows is the system's: the events a browser is made to dispatch stay in one
page. This reads one command per line, and answers each with a line once the screen has done it:

    move X Y                puts the pointer at X, Y
    press / release         the pointer's main button
    escape                  the Escape key
    place WIDTH X Y         puts the window that is WIDTH wide at X, Y, above the others;
                            answers "missing" when there is none yet
"""

import ctypes
import sys

x11 = ctypes.CDLL("libX11.so.6")
xtest = ctypes.CDLL("libXtst.so.6")
Window = ctypes.c_ulong
ESCAPE = 0xFF1B

x11.XOpenDisplay.restype = ctypes.c_void_p
x11.XDefaultRootWindow.restype = Window
display = ctypes.c_void_p(x11.XOpenDisplay(None))
if not display:
    sys.exit("no X screen at DISPLAY")


def top_level_windows():
    root, parent, count = Window(), Window(), ctypes.c_uint()
    windows = ctypes.POINTER(Window)()
    x11.XQueryTree(
        display,
        Window(x11.XDefaultRootWindow(display)),
        ctypes.byref(root),
        ctypes.byref(parent),
        ctypes.byref(windows),
        ctypes.byref(count),
    )
    return [windows[index] for index in range(count.value)]


def width_of(window):
    root, x, y = Window(), ctypes.c_int(), ctypes.c_int()
    width, height, border, depth = (ctypes.c_uint() for _ in range(4))
    results = (root, x, y, width, height, border, depth)
    x11.XGetGeometry(display, Window(window), *(ctypes.byref(result) for result in results))
    return width.value


def place(width, x, y):
    for window in top_level_windows():
        if width_of(window) == width:
            x11.XMoveWindow(display, Window(window), x, y)
            x11.XRaiseWindow(display, Window(window))
            return "done"
    return "missing"


def run(name, *numbers):
    if name == "place":
        return place(*numbers)
    if name == "move":
        xtest.XTestFakeMotionEvent(display, -1, *numbers, 0)
    elif name in ("press", "release"):
        xtest.XTestFakeButtonEvent(display, 1, name == "press", 0)
    elif name == "escape":
        key = x11.XKeysymToKeycode(display, Window(ESCAPE))
        xtest.XTestFakeKeyEvent(display, key, 1, 0)
        xtest.XTestFakeKeyEvent(display, key, 0, 0)
    else:
        sys.exit(f"unknown command {name}")
    return "done"


for line in sys.stdin:
    command, *arguments = line.split()
    answer = run(command, *map(int, arguments))
    x11.XSync(display, 0)
    print(answer, flush=True)
