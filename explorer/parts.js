// Everything the page says lives here. Swap names and numbers when the exact parts are chosen.
export const PARTS = {
 battery:{n:'Battery',g:'Power',w:'Stores all the energy. It sits low in the base because it is heavy, and low weight stops the robot tipping.',x:'Everything goes dark and the arms drop.'},
 fuse:{n:'Main fuse and switch',g:'Power',w:'If a wire shorts, the current shoots up. The fuse melts first, so the wire does not catch fire.',x:'Same as no battery. That is its job.'},
 estop:{n:'Emergency stop',g:'Power',w:'The big red button. It cuts power to the motors only. The computer has its own feed, so it stays awake and knows what happened.',x:'Motors go limp and raised arms fall. A real arm needs brakes, springs or a slow release here.'},
 pdb:{n:'Power splitter',g:'Power',w:'One thick cable in, several out: one for each arm, the neck and the wheels. Each branch gets its own smaller fuse.',x:'No motor gets power. The computer still runs.'},
 dcdc:{n:'Voltage converter',g:'Power',w:'Motors want high voltage. Computers want a low, steady one. This steps it down.',x:'The computer and controller shut off. Motors have power but nobody telling them what to do.'},
 computer:{n:'Main computer',g:'Brains',w:'Runs the slow, clever software: seeing, reading your cardigan, and deciding where the hand should go.',x:'The robot has reflexes but no ideas. The motors stop getting new targets and hold still.'},
 mcu:{n:'Motor controller',g:'Brains',w:'A small fast board. It takes "hand goes here" from the computer and sends every motor its own target, hundreds of times a second.',x:'The computer is still thinking, but nothing reaches the motors.'},
 wifi:{n:'Wi-Fi antenna',g:'Senses',w:'Picks up the messages from your cardigan.',x:'The robot stops copying you. It should freeze safely, never carry on with old commands.'},
 cams:{n:'Cameras',g:'Senses',w:'Two eyes, so it can judge distance. Pictures go straight to the main computer.',x:'It can still copy your arm, but it cannot find a mug by itself.'},
 imu:{n:'Balance sensor',g:'Senses',w:'Feels tilt and bumps, like your inner ear. It warns the controller if the robot starts to tip.',x:'It would not notice being pushed over.'},
 voice:{n:'Speaker and microphone',g:'Senses',w:'How it talks and listens. This is most of what makes it feel like a friend.',x:'It goes quiet. Movement is not affected.'},
 neck:{n:'Neck motors',g:'Motors',w:'Two small motors: turn and nod. Looking at you is a tiny movement that matters a lot.',x:'The head stays put, so the cameras cannot look around.'},
 m1:{n:'Shoulder swing motor',g:'Motors',w:'Swings the whole arm forward and back. It carries the arm and whatever is in the hand, so it needs to be the strongest.',x:'The arm drops, and every motor after it on the chain goes dead too.'},
 m2:{n:'Shoulder lift motor',g:'Motors',w:'Lifts the arm out to the side. It works just as hard as the first one.',x:'Everything further down this arm goes dead.'},
 m3:{n:'Upper arm twist motor',g:'Motors',w:'Twists the upper arm, so the elbow can point in or out.',x:'The elbow, wrist and hand go dead.'},
 m4:{n:'Elbow motor',g:'Motors',w:'Bends the elbow. It only carries the forearm, so it can be smaller.',x:'The forearm, wrist and hand go dead.'},
 m5:{n:'Forearm twist motor',g:'Motors',w:'Turns the palm up or down, like turning a key.',x:'The wrist and hand go dead.'},
 m6:{n:'Wrist motor',g:'Motors',w:'Tips the hand up and down so a mug stays level.',x:'The hand goes dead.'},
 servos:{n:'Finger motors',g:'Motors',w:'Five little motors in the forearm, where there is space. They pull the fingers from a distance, like your own forearm muscles.',x:'The fingers spring open and the mug falls.'},
 hand:{n:'Hand',g:'Body',w:'Five fingers with three bones each. Cables curl them, springs open them again. Soft tips give grip.',x:'Nothing to hold things with.'},
 drive:{n:'Wheel motors and driver',g:'Motors',w:'The motors are inside the wheels, like a hoverboard. One board drives both.',x:'It stays where it is.'},
 fan:{n:'Cooling fan',g:'Body',w:'Pulls in room air at the back and pushes it between the frame and the soft body, past the motors, then out at the neck and cuffs. It only speeds up when the motors get hot, so it stays quiet the rest of the time.',x:'Heat builds up under the foam. The motors would have to work less hard so they do not overheat.'},
 frame:{n:'Hard frame',g:'Body',w:'The skeleton: a metal column, plates and printed brackets. All the forces go through this, not the soft part.',x:null},
 skin:{n:'Soft body',g:'Body',w:'Foam or sealed air pads under fabric, over the frame. Sealed pads stay soft without a fan running, so they are silent. It makes a hug feel nice and hides the pinch points. It also traps heat, so the motors need a way to cool.',x:null},
 sleeve:{n:'Your cardigan',g:'You',w:'Shown here as one sleeve. It senses how your arm moves and how hard you squeeze.',x:'The robot has nobody to copy.'},
 hub:{n:'Cardigan hub',g:'You',w:'The small board on the cardigan that sends your movement over Wi-Fi.',x:'No messages leave the cardigan.'},
};
// kind: power | motor (command chain) | data | air | pull
export const FLOW = {
 power:{c:'#e5304b',n:'Motor power'}, low:{c:'#f08a24',n:'Low voltage'}, motor:{c:'#1597b8',n:'Motor messages'}, data:{c:'#7a5bd6',n:'Pictures and data'}, air:{c:'#d94f8c',n:'Wi-Fi'}, pull:{c:'#6b6f76',n:'Finger cable'}, cool:{c:'#5bb8e8',n:'Cooling air'},
};
export const STEPS = [
 {t:'You reach',p:'sleeve',on:[],w:'You lift your arm. The cardigan senses the movement in your arm.',where:'On the cardigan',pose:'reach'},
 {t:'It sends a message',p:'hub',on:['air'],w:'The hub packs your movement into a tiny message and sends it, many times a second.',where:'Cardigan hub, then Wi-Fi',pose:'reach'},
 {t:'The computer decides',p:'computer',on:['cam','air'],w:'It turns your movement into a goal: put the hand there. The cameras check where the mug really is. A trained policy could make this choice instead of you.',where:'Main computer, about 50 times a second',pose:'reach'},
 {t:'The goal becomes angles',p:'mcu',on:['usb'],w:'"Hand there" is no use to a motor. Software works out the angle every joint needs to get the hand to that spot.',where:'Computer and motor controller',pose:'reach'},
 {t:'Every motor gets its angle',p:'m2',on:['canR'],w:'One thin cable runs from motor to motor. Each motor only listens for its own number.',where:'Motor cable, hundreds of times a second',pose:'reach'},
 {t:'Current makes it turn',p:'m1',on:['pR','pBat','pFuse','pStop'],w:'A board inside the motor lets just enough battery current through. More current means more push.',where:'Inside each motor, thousands of times a second',pose:'there'},
 {t:'The fingers close',p:'servos',on:['handR','tendR'],w:'You squeeze, so the finger motors wind in their cables and the hand grips.',where:'Forearm to fingertips',pose:'grip'},
 {t:'It checks itself',p:'m4',on:['canR','usb'],w:'Every motor reports its real angle back. If it is not there yet, it pushes harder. This loop never stops, and it is why the arm stays up.',where:'All the way back up the chain',pose:'lift'},
];
export const MOTOR = [
 {id:'cap',n:'Back cover',w:'Protects the electronics and carries heat away.'},
 {id:'board',n:'Driver board',w:'The motor’s own little brain. It switches current between the coils at exactly the right moment.'},
 {id:'sensor',n:'Angle sensor',w:'A magnet on the shaft and a chip that reads it. This is how the motor knows its own angle.'},
 {id:'stator',n:'Copper coils',w:'Stay still. Current turns them into magnets, one after another, in a circle. This is where the heat comes from.'},
 {id:'rotor',n:'Magnet ring',w:'Chases the coils round and round. It spins fast, but weakly.'},
 {id:'gears',n:'Gears',w:'Swap speed for strength. Here the middle gear turns 6 times for every turn of the arm, so the push is about 6 times bigger.'},
 {id:'out',n:'Output plate',w:'The slow, strong end. The next part of the arm bolts on here.'},
];
export const TYPES = [
 ['Hobby servo','Motor, gears and board in one box. Cheap and easy. Weak, and stiff to push back.'],
 ['Brushless with low gearing','The one shown here. Strong, smooth, and gives way when you push it, so it suits hugging. Costs more.'],
 ['Stepper','Moves in exact clicks. Cheap, but heavy for its strength. Great in 3D printers.'],
 ['Wheel hub motor','Built into a wheel. Strong and cheap second-hand from hoverboards.'],
];
