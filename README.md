<p align="center"><img src="images/pudding.svg" alt="A wobbling flan sweeps out a rainbow with its arms, and the word Pudding pops up in icing letters" width="100%"></p>

<h1 align="center">Pudding</h1>

<p align="center">A soft, huggable robot you should be able to build at home.</p>

<p align="center"><b><a href="https://anushaisawesome.github.io/pudding-bot/explorer/">Take Pudding apart in 3D</a></b></p>

![Pudding with half its soft body peeled off, showing the motors and wires](images/explorer.jpg)

I want people to have a Pudding in their house. The goal is to make it as cheap as I can, with parts you can buy and put together yourself.

Pudding will be about 150 cm tall and copy your movements through a [wearable I'm also building](https://github.com/anushaisawesome/emg-scope).

## Where it's at

Pudding is an idea and some simulations. **There's nothing to build yet, so please don't buy parts.** I'm posting it this early so you can see what changes and why.

- [Build log](LOG.md): what I tried and what went wrong
- [Strength goals](BENCHMARK.md): what Pudding has to be able to lift
- [Early mock-ups](early-mockups): the three robots that came before this one

## Run the 3D explorer yourself

```
git clone https://github.com/anushaisawesome/pudding-bot
cd pudding-bot/explorer
python3 -m http.server 8000
```

Then open http://localhost:8000. It needs the internet to load [three.js](https://threejs.org).

## Ideas welcome

If you've built something soft, strong or cheap, [open an issue](https://github.com/anushaisawesome/pudding-bot/issues) and tell me what I'm getting wrong.
