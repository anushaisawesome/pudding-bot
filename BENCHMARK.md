# What "strong and useful enough" means
Read from the papers' own text unless marked. 1 kg at full reach stays the minimum (my own bar).

| # | Test | Pass mark | Source |
|---|---|---|---|
| 1 | **Everyday strength:** hold the heaviest object in the YCB set (1.72 kg wood block) at full reach, forward and sideways, without overheating | 1.72 kg continuous. Minimum 1.0 kg | [YCB set](https://arxiv.org/abs/1502.03143), about 77 standard objects. Heaviest kitchen ones: full Windex bottle 1.022 kg, skillet 0.95 kg |
| 2 | **Grip:** YCB Gripper Assessment. Grasp, lift, hold 3 s, turn 90 degrees, hold 3 s, at 4 slightly shifted positions. Up to 4 points a position | Report score. Compare with the Yale Model T and T42 results in the paper | YCB appendix B |
| 3 | **Usefulness:** YCB Table Setting. Mug, plate, fork, spoon, knife, bowl moved to marked spots. 4 points each if fully inside | Out of 24. Needs a real robot or a trained policy, so later | YCB appendix B |
| 4 | **Hand strength and slip:** squeeze a split cylinder, then pull a pipe out of the grip. Report mean and 95% range. NIST's own example used 32 cycles | Report number | [NIST SP 1227 draft](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.1227-draft.pdf) |
| 5 | **Precision:** return to the same point again and again carrying 100% of rated load | Report mm | ISO 9283, 1990 preview only. Superseded by 1998 |
| 6 | **Tipping:** pull at full reach until it starts to tip, compare with the sums | Must beat test 1 with margin | Method from [Stretch](https://arxiv.org/pdf/2109.10892): tipped at 3.46 kg at 0.69 m, model said 3.47 |
| 7 | **Household forces:** pull drawers and cabinet doors | 20 N | Figure quoted in the Stretch paper |

**Compare against**
- Kinova Jaco, a commercial assistive arm: 1.6 kg continuous at mid reach, 1.3 kg temporary at full reach, 5.2 kg arm ([maker](https://assistive.kinovarobotics.com/product/jaco-robotic-arm)).
- OpenArm: 4.1 kg nominal (maker).
- People: women's best 5-second push with the arm out sideways averaged 1.76 to 1.78 N per kg of body weight, men 2.18 (400 adults, [Bradley and Pierpoint 2023](https://ijspt.scholasticahq.com/article/83938)). That is a brief maximum, not a hold. Where on the arm it was measured wasn't in the text read, so don't turn it into Nm.

**Not read:** ISO 18646-3 (service robot manipulation: grasp strength, slip, doors), the closest official standard. The site refused access and the full text is paid.
