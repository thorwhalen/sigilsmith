# Face perception for a small cartoon-avatar set: what makes faces distinct, recognisable and readable at 24 to 128 px

Date: 2026-12-05. Research for issue #27 (a parametric cartoon-avatar generator meant to give at least 1,000 distinguishable faces or busts for org-chart and list views, sized about 24 to 128 px, with some features used to encode meaning). Companion to [the earlier identity report](../identity-and-images.md), whose findings on picture superiority, visual-search channels and hash visualisation are not repeated here [1].

## Summary and recommendation

- **For faces you do not know, the outside of the head carries identity: hair, hairline and head outline.** Unfamiliar faces are recognised as well from external features as from internal ones, while familiar faces are recognised better from internal ones [2][3]. The internal advantage builds up over days of exposure [4]. Swapping a single part shows the head outline dominates, then eyes with eyebrows, then mouth, with the nose barely noticed [5]. Colleagues in an org chart start out as unfamiliar avatars, so **hair silhouette and hair colour are the strongest identity channels.** That is a reason not to use them for meaning.
- **At 24 to 32 px, almost no internal facial detail survives.** Recognising photographic faces needs roughly 8 to 16 cycles per face width [6][7]. Accuracy drops sharply below about 15 to 18 pixels across the face [8], and unfamiliar-face matching is near chance at 8 pixels per face [9]. In a 24 px bust the face is about 11 px wide (estimate below), so eye colour, scarf pattern, mouth shape and expression are not reliably visible there. Below 48 px, identity has to come from **large shapes and large colour areas**: hair mass, silhouette, beard mass, glasses as a dark bar, skin and clothing colour. Colour helps most when shape is degraded [10], and filled dark areas ("mass") make drawn faces much more identifiable than lines alone [11].
- **Faces are perceived as wholes, so a face built from interchangeable parts is a new whole, not a list of parts.** Swapping one part can produce "a surprisingly different face" [5]. Parts are identified better inside a whole face than alone [12], and halves fuse into a new face [13][14]. Parts-based composites of real people are poor likenesses [15][16]. Counter-evidence: features matter too [17], combinations of local colours are recognised without an inversion cost [18], and flat schematic faces seem to be processed more analytically than photographs [19][20]. For a cartoon set this has two consequences. Never change a part of an existing identity, because changing hair alone disrupts recognition [21][22]. And treat the avatar as an arbitrary identity token, not as a likeness of the person.
- **Chernoff faces are a warning about encoding data in faces.** Face features differ widely in salience [23], and the same data mapped to different features changes classification error by about 25% [24]. Feature differences are found by serial search, not at a glance [25]. Faces do not pop out among other faces [26]. So **put meaning in a large, separable colour region (scarf, top or background ring) with at most about 7 categories** [27], doubled by shape or text for colour-blind viewers [28][29]. Do not put meaning in facial features.
- **Expression should not be an identity dimension.** Identity and expression interact: expressive images get confused across identities [30], expression changes slow recognition of unfamiliar faces [31], and familiarity strengthens the coupling [32]. Viewers also infer traits from a face within 100 ms [33], including from neutral faces that merely resemble an emotion [34]. A randomly "grumpy" avatar would label a real colleague. Use one mild, positive expression for the whole set.
- **Skin tone should vary, for representation, but must carry neither identity nor meaning.** People discriminate faces of their own race better [35]. Race category distorts perceived skin lightness [36], and hairstyle can change which race a face is seen as [37][38]. In the one feature-sensitivity study with full text available here, skin colour was a low-sensitivity feature [39]. Let hair colour vary independently of skin tone, so that people with darker skin are not left with fewer distinguishable identities (inference from [39]).
- **Accessories are strong cues, which makes them dangerous ones.** Adding or removing glasses lowers matching accuracy, and observers lean towards "different person" [40][41]. Changing hairstyle, or taking glasses away, costs more than adding glasses [22]. Disguises such as glasses, a wig or a beard can push recognition close to chance [42]. An accessory is therefore fine as a permanent part of one identity, but must never be toggled on and off for a status or a theme.
- **Estimate, not a finding: about 1,000 avatars cannot be told apart by face alone at 24 to 32 px if features are assigned by hashing.** With the levels a 24 px bust can carry (6 hair colours × 10 hair or headwear silhouettes × 3 visibly different skin groups × 2 facial-hair states × 2 glasses states × 2 face shapes = 1,440 combinations), 1,000 hashed people give about 350 identical pairs and about 6,600 pairs that differ in only one feature. Adding top colour (8) as an identity channel gives 11,520 combinations and still about 43 identical pairs. A population-aware assignment can guarantee that every two people differ in at least two features, for up to about 1,150 people. At 96 to 128 px, with eye colour, eyebrows, more glasses styles and small accessories, there are about 650,000 combinations and hashing works (under one identical pair expected). But the same people seen at 24 px fall back to the small code. **Recommendation:** always show the name next to small avatars, as the earlier report found [1]. If 1,000 people must be distinct at 24 px, use population-aware assignment of a code with minimum distance 2 rather than a pure hash, and have the evaluation harness measure near-duplicate pairs at each render size.

## How this report was built

Bibliographic details for every DOI were checked against OpenAlex or Crossref (title, authors, venue, year, pages). Abstracts were read from OpenAlex, from Semantic Scholar, or from the publisher. Full text was read for Sinha et al. [43], Abudarham and Yovel [39], Morris et al. [25], Healey [27] and Toseeb et al. [21]. Where only a machine summary (Semantic Scholar TLDR), a secondary description or a title was available, the text says so, and the section "What could not be verified" lists those cases. The capacity and pixel estimates are mine and are labelled **Estimate**. Inferences are labelled **Inference**. Design-practice sources (game art, emoji standards, palettes) are labelled **Practice** and are not scientific evidence. The related open-source package `facewise` (reeleehq/facewise) does face detection and landmarks in the browser. It has no perception or distinctiveness tooling, so it contributed nothing here; see Open questions for one possible use.

Eleven web searches were run, well under the budget of about 40; none was refused. Everything else was fetched directly by DOI.

## Terminology

- **Face space**: faces as points in a multidimensional psychological space; the norm-based variant codes each face as a vector from the average face [44][45].
- **Distinctiveness / typicality**: distance from the norm and density of neighbours. Distinctive faces are remembered better [46][44].
- **Caricature / anticaricature; caricature advantage; superportrait**: exaggerating, or reducing, a face's deviations from the norm [47][48].
- **Internal vs external features**: eyes, brows, nose and mouth vs hair, hairline, ears and head or chin outline [2][21].
- **Cue saliency / feature saliency**: how much a change in a given feature is noticed [49][50].
- **Critical features / perceptual sensitivity (PS)**: features whose change alters perceived identity [39].
- **Holistic, configural, featural processing**: first-order relations (the eyes-above-nose layout), holistic gluing of parts, and second-order relations (spacing) [51]. They are measured with the **composite face effect** [13][14], the **part-whole effect** [12] and the **face inversion effect** [52].
- **Pictorial vs structural codes**: memory for one particular image vs for the face across images [53][31].
- **Familiar vs unfamiliar face processing** [54][55].
- **Cycles per face (c/face, c/fw), critical spatial-frequency band; spatial quantisation (pixelation)** [6][8].
- **Other-race effect (ORE), also own-race bias or cross-race effect** [35].
- **Absolute identification / channel capacity; integral vs separable dimensions** [56][57].
- **Chernoff faces; glyph** [58][59].
- **Uncanny valley; perceptual mismatch; baby schema (Kindchenschema)** [60][61][62].
- **Crowding**: nearby items impair recognition of a target [63].
- **Practice terms**: *silhouette readability*, *value contrast*, *thumbnail test* [64][65]. Skin-tone scales: *Fitzpatrick* [66], *Monk* [67], *emoji modifiers* [68].

## 1. Which features carry identity, and which are discriminated fastest

**Internal vs external.** Ellis, Shepherd and Davies found that famous faces were identified better from internal features, while unfamiliar faces were recognised equally well from internal or external ones [2]. Young et al. found internal features were matched faster for familiar than for unfamiliar faces, with no such difference for external features. The effect appeared only when the task required matching faces rather than identical photographs [3]. Bonner, Burton and Bruce tracked learning over three days: matching from internal features improved until it equalled matching from external features, which stayed flat [4]. Several matching studies summarised by Toseeb et al. report an external-feature advantage for unfamiliar faces (secondary description) [21]. One disconfirming result is cultural: Egyptian adults showed an internal-feature advantage even for unfamiliar faces, which the authors attribute to experience with headscarves, while British adults and Egyptian children showed the usual external advantage [69]. The external-feature dominance is therefore learned, not universal.

**Saliency rankings.** In Photofit arrays where distractors differed from the target in one feature, changes to the forehead and hairline were noticed most, then eyes and mouth, and nose changes least [49]. With interchanged features in real photographs, the head outline dominated, then eye with eyebrow, then mouth, then nose, which was "hardly noticed" [5]. With random apertures, eyes and eyebrows ranked first, closely followed by the hairline above the temples, then mouth and upper lip. Haig also warns that individual differences are strong and that "uncritical application of generalised feature saliency lists is neither useful nor appropriate" [50]. **For schematic, line-drawn faces (the closest case to cartoons)**, outline and eyes were more salient than nose and mouth on both speed and errors. In emotional faces, the mouth became the most salient feature, except in the angry face [70]. Bubbles experiments show that the regions a viewer uses depend on the task: identity, gender or expression [71]. Eye movements go to a point just below the eyes, which a foveated ideal observer predicts as optimal [72].

**Eyebrows.** Removing the eyebrows from familiar faces hurt recognition more than removing the eyes [73]. Sinha et al. suggest eyebrows survive image degradation because they are large, high-contrast and sit on a convexity [43].

**Critical features.** Abudarham and Yovel rated 20 features of natural (Caucasian male) faces. The highest perceptual sensitivity was for lip thickness (0.80), hair colour (0.77), eye colour (0.75), eye shape (0.72), eyebrow thickness (0.71), ear protrusion and hair length (0.71). Skin colour (0.45), face proportion (0.53), eye distance (0.37) and mouth size (0.34) were among the lowest. Changing five high-sensitivity features changed perceived identity; changing five low-sensitivity ones did not (full text read) [39]. The authors warn that hair colour may not be discriminative among Asian or African faces, where it varies little [39]. A follow-up found the same features are used for familiar faces [74].

**Hair as a confound and as a cue.** In the Sinha and Poggio "presidential illusion", one politician's internal features placed under another's hair and outline read as the second person. This is a title-verified Nature correspondence; the content is taken from Toseeb et al.'s description [75][21]. With and without hair, recognition was equal when the hair condition stayed the same, but it fell substantially when hair was added or removed between study and test [21]. Children under about ten are "easily fooled by simple disguises" [76].

**Implication (Inference):** at the scale of an org chart, with newly met and partly familiar people, hair silhouette, hairline and hair colour are the identity carriers. Eyebrows and glasses (horizontal bands at eye level) come next. Nose and mouth size carry little.

## 2. Holistic and configural vs featural processing, and parts-based cartoons

**The classic evidence.** Inverted faces are disproportionately hard to recognise [52]. Aligned top and bottom halves of different faces fuse into a new face, and inversion removes the effect [13]. More than 60 composite-paradigm studies are reviewed by Rossion [14]. A part is recognised better within the whole face than alone, which does not hold for scrambled faces, inverted faces or houses [12]. Holistic effects are carried mainly by low spatial frequencies [77]. That suits small renderings, which keep only low frequencies.

**Disconfirming and qualifying work.**
- How holistic processing is measured matters: the two composite designs give effects that differ by nearly threefold and do not correlate [78].
- Featural and configural information contribute separably [17].
- Faces that differ only in a combination of local colours, such as eye colour plus hair colour, show no inversion effect, while faces that differ in spacing do [18]. **Colour-coded parts are processed as features, not configurations.**
- Shape, not surface colour, drives the composite effect, and removing 3D shape removes it [19]. Schematic faces show "little evidence of any strong holistic pooling" of top and bottom halves [20].
- Faces are recognised by parts in the crowding sense, just like words [63].
- Stretching a face vertically to twice its height leaves recognition unaffected [79], and faces compressed to a quarter of their width are still recognised [43][80]. Absolute distances are not what identity depends on.

**Parts-based faces as likenesses.** Photofit, a kit of interchangeable feature parts, has "an inherent limitation" in recall [15]. A meta-analysis of composites found that feature-based systems (E-FIT, PRO-fit) are named far less often than holistic EvoFIT composites, by about a factor of four. Correct naming of feature composites is "usually low (M = ~5%)" (search snippet of [16]; full text not read).

**Implications for interchangeable cartoon parts (Inference).**
1. Each combination of parts reads as one gestalt, so two avatars that share many parts can look "the same person" even if one part differs (compare the big-picture confusions in fingerprint comparison in [1]). Fix a minimum number of differing parts between any two identities (see the Design rules).
2. Changing one part of an existing avatar (new hair for a promotion, glasses toggled for a status) is not a small edit. It risks reading as a different person [21][40].
3. Flat, colour-coded cartoon parts are processed more featurally than photographic faces [18][19][20]. That makes a cartoon set more like a glyph set, which helps encoding but means cartoon faces gain less from human face expertise.
4. The avatar should not be presented as a likeness of the real person. Parts-based faces are poor likenesses [16], and a cartoon is a different medium from the photograph users may know [81].

## 3. Resolution: how many pixels identity needs, and what survives at 24 to 32 px

**Findings (photographic faces).**
- Block portraits of familiar faces at 16 × 16 blocks are recognised well [82]; this is reported via Sinha et al., since Harmon's article has no abstract online [43]. Blurring a blocked image improves recognition, because the block edges mask it [83].
- Familiar faces blurred to the equivalent of 7 × 10 pixels were recognised more than half the time, with ceiling at 19 × 27 [43].
- Identification fell abruptly between 18 and 15 pixels per face width and was flat above 18 [8].
- With 9, 11, 12, 21, 23, 42 and 45 pixels per face, accuracy declined nonlinearly. The authors inferred that removing "a critical range of at least 8-16 cycles per face" explains the drop [6]. Low- and high-pass filtering point to the same 8 to 16 c/face band [7] (TLDR only).
- Recognition uses a narrow band under two octaves of mid object frequencies [84] (TLDR only). Face identification was possible only at 8.8 and 17.5 c/object of the bands tested [85] (TLDR only).
- Unfamiliar-face matching declines gradually with pixelation and is close to chance at 8 pixels per face width. Showing the pixelated face smaller improves matching [9].
- Familiar viewers recognise people in poor CCTV footage that unfamiliar viewers, police officers included, cannot [86]. Pixelation and blurring do not fully mask familiar identities [87].
- Viewing distance acts as a low-pass filter on the face [88]. Horizontal structure (brows, eyes, mouth bands) carries most identity information [89]. Scenes are categorised from 32 × 32 colour thumbnails [90].

**Estimate: pixels per face in a bust avatar.** Assume the face is about 45% of the avatar box width in a head-and-shoulders bust. This is an assumption; measure it on the actual art.

| Avatar box (CSS px, 1× density) | Face width (px) | Nyquist limit (c/face) | Against the literature |
|---|---|---|---|
| 24 | ~11 | ~5.5 | Below the 8-16 c/face band [6]; below the 15-18 px threshold [8]; near the 8 px chance level for unfamiliar matching [9] |
| 32 | ~14 | ~7 | Just below the band; at the threshold |
| 48 | ~22 | ~11 | Inside the band |
| 64 | ~29 | ~14 | Inside the band |
| 128 | ~58 | ~29 | Above the band: all photographic identity information fits |

On 2× and 3× screens the device-pixel limit doubles or triples. The binding limit is then the visual angle at the real viewing distance [88], which this report does not compute. The thresholds above are for photographs of real faces. A cartoon designed for small sizes moves identity into low frequencies on purpose: flat colour areas, filled masses and thick outlines. That is why it can do better than these numbers [11][10].

**What survives at 24 to 32 px (Estimate, with basis).** Any feature that must be readable needs to be at least about 2 px in its smallest dimension, from the sampling limit. That is about 1/6 of the face width at 24 px.
- **Survives:** head and hair silhouette; hair colour; skin colour (as an area); clothing, scarf and background colour; beard mass; glasses as a dark horizontal bar 1 to 2 px thick; eyes as dots.
- **Lost or unreliable:** eye colour (the iris is at most 1 px), scarf or clothing pattern (stripes of 1 px alias), eyebrow shape, lip thickness, mouth curvature (and so expression), small earrings and badges.
- **Basis:** the pixel table; colour helps exactly when shape is degraded [10]; filled "mass" makes drawn faces recognisable where lines alone fail [11]; horizontal bands carry identity [89].

**Practice.** Character artists check readability by filling the figure with one colour (silhouette), shrinking it to a thumbnail and converting it to greyscale (value). Team Fortress 2's published rendering approach explicitly aims for players to "read" characters through silhouette, rim highlights and variation in luminance and hue [64]. A practitioner essay contrasts TF2's value hierarchy with Overwatch's reliance on silhouette [65] (search snippet only).

## 4. Face space, distinctiveness and caricature

**Face space.** Valentine's framework treats faces as points in a multidimensional space. It explains why distinctive faces are recognised better, and it links the effects of distinctiveness, inversion and race [44]. Typical faces are remembered worse than unusual ones because of inter-item similarity [46]. Adaptation aftereffects support norm-based coding [45]. Watching cartoons with abnormally large eyes shifts preferences for human faces towards larger eyes. This suggests that cartoon and human faces share one representation [91].

**Caricature advantage.** Line-drawn caricatures of familiar faces were identified faster than veridical drawings, with no difference in accuracy, and were rated the best likeness [48]. In photographic caricatures the best likeness came at a small exaggeration of about +4.4%. The speed advantage was small (about 3%) and appeared mainly on mismatch trials [92]. Caricatures were identified more accurately and sat further from the origin and in less dense regions of a multidimensional-scaling face space [93]. Line-drawn caricatures worked as superportraits, but photographic caricatures did not [94]. Training with caricatures improved later recognition of the real faces [95].

**Disconfirming work.** Recognition was "seriously disrupted by any medium shift, especially those involving caricatures" [81]. Tversky and Baratz tested the superiority of caricatures over photographs in three tasks; per my recollection photographs did better, but only the title and a machine summary were available [96]. Accurate line drawings of familiar faces were recognised far worse than photographs: 47% vs 90%, reported via Sinha et al. [97][43].

**Implications (Inference).**
1. Build distinctiveness into the level design. Spread levels to the extremes of each dimension, and avoid a dominant "default" option shared by many avatars (say, short brown hair), which creates a dense, typical region of the set [46][93].
2. Sample levels uniformly rather than at their real-world frequencies, so that no region of the avatar space is crowded. This trades realism for distinctiveness; for skin tone see section 7.
3. A cartoon is a medium of its own. Recognition transfers poorly across media [81], so the avatar becomes a new token that people learn, not a portrait of someone they know.

## 5. How many dimensions and levels can people use? Chernoff faces

**Absolute judgement.** For one dimension, people identify about 2.6 bits on average, roughly 6.5 categories. Hue gave 3.1 bits (about 8 categories) in Eriksen's data as reported by Miller [56]. Several dimensions together raise total capacity but lower accuracy on each [56]. In one example, six auditory variables at five values each transmitted 7.2 bits, about 150 categories, and finer subdivision of each variable gave little extra [98][56]. Halsey and Chapanis measured the number of absolutely identifiable spectral hues; title only [99]. For visual search, Healey found that up to seven isoluminant colours could each be found rapidly and accurately among the others, provided colour distance, linear separation and colour category were controlled (full text read) [27].

**Dimensionality of face space.** Eigenface analyses represent faces with a low-dimensional vector [100]. A psychophysical estimate puts the face space human observers use for familiar faces at about 100 to 200 eigenface dimensions [101]. In macaques, face cells encode position along axes of a 50-dimensional shape-and-appearance space [102]. People know about 5,000 faces on average, with large individual differences [103]. Real faces therefore use far more dimensions than a cartoon can give. A cartoon set has perhaps 6 to 10 usable dimensions at small sizes (section "Design rules").

**Chernoff faces and their critics.**
- Chernoff proposed cartoon faces with up to 18 parameters for multivariate data [58]. Randomly permuting which variable goes to which feature changed classification error by about 25% [24].
- Similarity ratings showed large differences in salience. Mouth curvature, face height, eye length and eyebrow length were highly salient; face-ellipse eccentricity, mouth position, eye separation and slant, and brow height had little influence [23].
- A search experiment found Chernoff features are not pre-attentive. Accuracy in 0.1 s trials was at chance, and even with two seconds a display of 50 faces "did not produce highly accurate results"; eye size and eyebrow slant were the most accurate features (full text read) [25].
- Lee et al. compared four visualisations of binary data. Chernoff faces were among them, per the title of a conference version that was not retrieved. Only a machine summary of the journal paper was read, so how Chernoff faces ranked is not claimed here [104].
- Face features are a textbook case of integral rather than separable dimensions in Garner's sense, which predicts interference between features [57]. Garner and Felfoldy's paper is cited for the concept; its abstract was not available. Identity and expression show the same kind of interaction, depending on familiarity [32][105].
- Glyph design guidance orders visual channels by discriminative capacity and assigns the most important categories to the strongest channels [106][59][107].

**Implications (Inference).**
1. Do not use facial features (eye size, mouth curve, brow slant) to encode data. They are unequal in salience, interact holistically and are found only by serial search [23][24][25].
2. Use at most about 5 to 7 levels on any one channel that must be identified, rather than merely seen as different [56][27]. Get capacity from more channels with a few levels each, not from finer levels on one channel [98].
3. Encode meaning in separable, large-area channels (a coloured scarf, top or ring), not in integral face features.

## 6. Colour on faces

- **Colour helps identity when shape is degraded.** Recognition of blurred faces was significantly better in colour than in greyscale. The authors suggest colour helps segmentation (finding hairline and face boundaries) more than it supplies diagnostic cues [10]. Low resolution is exactly the 24 px condition.
- **Pigmentation matters as much as shape.** Contrast negation impaired matching only when faces differed in pigmentation [108]. Sinha et al. list pigmentation as at least as important as shape [43]. A dissenting result: with hue and luminance manipulated separately, the loss of shape-from-shading explained more of the negation effect than pigmentation did [109].
- **Hair colour has high perceptual sensitivity; skin colour has low** (Caucasian male faces) [39].
- **Combinations of local colours** (eye plus hair colour) are recognised without an inversion cost, which suggests they are processed as features [18].
- **Colour at small sizes.** Perceived colour differences vary with mark type and size, and small marks need larger differences [110]. There are 11 basic colour terms in English, which mark the most reliably named categories [111]. Naming models can measure how distinct two colours are by name [112]. A method exists for choosing maximally distinct categorical palettes in CIELAB [113].
- **Colour-vision deficiency.** Red-green deficiency affects about 8% of European men and 0.4% of European women, and 4% to 6.5% of men of Chinese and Japanese ethnicity [29]. Dichromat appearance can be simulated colorimetrically [114]. **Practice:** do not convey information in colour alone; double it with shape, pattern or labels, and use colour-blind-safe hues such as vermilion, bluish green, sky blue, orange and reddish purple [28].
- **Practice for skin tones.** Unicode emoji use five skin-tone modifiers based on the six-step Fitzpatrick scale, with types 1 and 2 merged. The default for human emoji is a non-realistic yellow such as #FFCC22. Hair components are kept to a small set (red, curly, white, bald) "because of the cartoon style" [68]. The Fitzpatrick scale was designed to classify white skin by its reaction to ultraviolet light for dosing phototherapy, not to describe appearance [66]. The Monk Skin Tone scale has 10 shades and was designed with Google to be more inclusive; its validation is so far mainly in the US [67] (blog source, practice).

**Implications (Inference).**
1. Hair colour is the best colour channel for identity on the face itself. It is a large area, it survives small sizes and it is highly discriminable [39][10].
2. Clothing, scarf and background colour are the best channels for meaning. They are large, separable from the face, and can be chosen to be colour-blind safe [27][28][110].
3. Keep hair colours and meaning colours in different regions of colour space (for example, natural hair hues plus a few saturated fantasy hues, against saturated clothing hues), so that a red-haired person is not read as belonging to the "red" group. This is untested and should be checked in the harness.
4. Check every palette in the harness with dichromat simulation [114].

## 7. Other-race effect and a diverse avatar set

- Own-race faces are remembered better, with more hits and fewer false alarms. This comes from a meta-analysis of 39 papers, 91 samples and almost 5,000 participants [35].
- Several explanations compete. People may code race-specifying information at the expense of individuating information [115]. Categorisation may suppress individuation [116]. Holistic processing may differ for other-race faces [117]. Local distinctive features and global shape may play different roles [118]. The CIM review argues the effect can be reduced by motivating people to individuate [116].
- Expectations about race distort perceived skin lightness: White faces were judged lighter than Black faces even when racially ambiguous faces were disambiguated only by a label [36]. Hairstyle can change the racial category assigned to an ambiguous face [37][38]. Those two papers' abstracts were not retrieved; the hairstyle detail comes from my recollection and from the description in [36].
- With avatars, a 210-avatar 3D library was validated for perceived race and gender, and avatars of some races were identified more accurately by participants of the same race [119]. No study of the other-race effect with flat cartoon avatars was found (one search).

**Implications (Inference).**
1. Skin tone is a representation dimension, not a code. It is perceived through a categorical lens [36], it has low identity sensitivity [39], and it would feed category-based processing at the expense of individuation [116][115].
2. Individuation must come from channels that work equally well across skin tones: hair silhouette, headwear, glasses, facial hair, clothing colour.
3. Do not tie hair colour to skin tone at realistic frequencies. Otherwise darker-skinned avatars, whose real-world hair colours vary little [39], get fewer distinguishable combinations.
4. Hairstyle and skin tone together can trigger racial categorisation [37]. Review the combination table with people from the communities depicted. This is a recommendation, not a finding.

## 8. Expression: separable from identity?

**Classic view.** Bruce and Young's model separates expression analysis from the recognition route for identity [53]. Calder and Young review this view and the evidence for and against it [120] (title and TLDR only). In Garner tasks, identity judgements were unaffected by variation in expression, but expression judgements were affected by identity [105]. Sinha et al. list "facial identity and expression might be processed by separate systems" [43].

**Disconfirming work.**
- Familiarity increases the integrality of identity and expression, and selective attention failed in both directions [32].
- Familiar faces were recognised fastest with moderately happy expressions [121].
- When people sorted varied real-world images by identity, expressive images were more often mixed across identities than neutral ones [30].
- Changing expression between study and test lowered recognition of unfamiliar faces [31].
- In schematic faces, emotion makes the mouth the most salient feature, except in the angry face [70].

**Small-size and trait effects.** Even at normal size, people disagreed on whether the same emoji rendering was positive, neutral or negative 25% of the time [122]. Trait judgements form within 100 ms [33]. Neutral faces that structurally resemble anger are judged threatening, and those that resemble happiness are judged positive [34].

**Recommendation (Inference).** Do not make expression an identity dimension. It would change perceived identity [30], be unreadable at 24 px (section 3), and attach traits to real colleagues [33][34]. Use one mild, positive expression for the whole set. Moderately happy faces are recognised fastest when familiar [121]. If expression is ever used, use it only for transient state, at 64 px and above, and with a text label.

## 9. Accessories, disguise and unfamiliar-face matching

- **Disguise.** Changes in appearance can bring recognition "almost to the level of chance". In a second experiment, glasses, a wig and a beard had orderly, dramatic effects [42]. In an eyewitness study, disguise of the robber lowered identification accuracy [123]; per my recollection the disguise was a hat that covered the hair, but the abstract does not say so. Evasion disguise lowers accuracy even for familiar observers [124]. Masks lower matching accuracy for both familiar and unfamiliar faces (title, plus a search snippet) [125].
- **Glasses.** Pairs where only one image had glasses lowered accuracy, and viewers tended to answer "different" [40]. Incongruent eyewear lowered matching, and sunglasses lowered rated trustworthiness [41]. Changing hairstyle or removing glasses harmed recognition more than adding glasses. Disguises seem to be encoded as part of the overall representation and interact with holistic processing [22].
- **Hats.** No study that isolates hats was found (one search). Hats cover the hairline and part of the head outline, which are the most salient external cues for unfamiliar faces [49][5]. So the effect of a hat should be judged by the same rule as a hair change (Inference).
- **Unfamiliar matching in general.** Even small changes of lighting and viewpoint hurt matching of unfamiliar faces [54]. Large individual differences suggest unfamiliar faces are processed differently from familiar ones [55]. Different photographs of the same face vary a lot [126].

**Implications (Inference).**
1. An accessory is an identity feature and must be permanent for that identity. Glasses, hats and facial hair must never come and go with themes, seasons or status [40][22][42].
2. Headwear should replace the hair silhouette as one level of that dimension, rather than being an independent dimension laid on top. A hat plus any hairstyle otherwise produces near-duplicates, since the hat hides the hair.
3. Cultural and religious headwear (headscarf, turban, kippah) should come from a person's own choice, never from a hash. This is a values recommendation, not a finding.

## 10. Uncanny valley, likeability and design practice

**Science.**
- Mori's essay proposed that near-human likeness produces eeriness [60]. A review found inconsistent support for the naive valley. There is good support for perceptual mismatch, for example realistic and stylised features combined [61]. Morphs of realistic and artificial faces were most unpleasant only when they also had abnormal features such as bizarre eyes [127]. Atypical proportions are more disturbing on photorealistic faces than on stylised ones, and mismatched eye and face texture is especially eerie [128].
- With artist-built stimuli, shape stylisation governed perceived realism and expression intensity, while material governed appeal. Realism alone was a poor predictor of appeal [129]. Render style changes how virtual humans are perceived [130] (abstract states the aim, not the result).
- Baby-schema features (round face, high forehead, large eyes) raise perceived cuteness [62]. Faces capture attention [131].

**Practice.**
- Readability at small size comes from silhouette first, then value grouping, then hue [64][65].
- Emoji standards use a non-realistic default skin colour and few hair variants [68].
- Colour-universal design doubles colour with shape [28].

**Implications (Inference).**
1. Stay fully stylised and consistent. Flat colour, uniform line weight, and no photographic texture on some parts but not others. Mismatch, not stylisation, is the risk [61][128].
2. Mildly neotenous proportions (large head and eyes) are likeable [62] and also give the eyes more pixels. Keep them the same across the set, so that eye size is not mistaken for a meaningful dimension.
3. Run a silhouette test and a greyscale test at 24 px as part of the harness.

## 11. Important points not asked about

1. **The avatar is the same picture every time, which makes the task easier.** Recognition of the identical image ("pictorial code") is easier than recognition of a face across images [31][53]. Learning from photographs stays partly image-specific [132], and same-photograph matching is easy for unfamiliar faces too [3]. Rendering must therefore stay identical across contexts. Each size should be a deterministic reduction of the same design, not a redesign that drops or moves parts unpredictably (Inference).
2. **Faces do not pop out among faces.** Search for a face or an expression among other faces is serial [26]. Whether real faces pop out among non-face objects is disputed [133][134]. In an org chart, finding "the person" by face is a serial scan; finding "the group" by a large colour region can be fast [27][1] (Inference).
3. **Crowding.** Nearby flankers impair recognition, including between faces and between face parts [63][135]. Dense grids of tiny faces need spacing; a ring or background disc can help separate them (Inference; spacing not measured here).
4. **Hair cues trigger gender categories and stereotypes** [136]. Brows, eyes and jaw carry gender information [137]. Mapping role to hair ("hair = role") would also map role to perceived gender (Inference). That is one more reason to keep meaning off the face.
5. **Hashing vs allocation.** A hash gives a stable, stateless mapping (the sigilsmith model), but it cannot guarantee distinctness within a population (see the Design rules estimate). Guaranteed distinctness needs a population-aware assignment, which is state the generator does not have today. This is an architectural choice for issue #27, not a perception finding.
6. **Users may want to choose.** People represent themselves with skin-tone choices; the Unicode modifiers exist for that reason [68]. A generated avatar for a real person should be overridable by that person (recommendation).

## Design rules for a 24-128 px cartoon avatar set

### Ranked identity dimensions by salience at small sizes

Rank order is a synthesis (Inference) from the sources cited in each row; there is no single study of cartoon busts at these sizes.

| Rank | Dimension | Basis | Readable from | Levels at 24-32 px | Levels at 48-64 px | Levels at 96-128 px |
|---|---|---|---|---|---|---|
| 1 | Hair or headwear silhouette (one dimension; headwear is a level) | [5][2][49][21][64] | 24 px | 8-10 | 10-12 | 12+ |
| 2 | Hair colour | [39][10][18] | 24 px | 5-6 | 6-7 | 7-8 |
| 3 | Top or clothing colour (if not used for meaning) | [27][110] | 24 px | 6-8 | 7-8 | 8 |
| 4 | Facial-hair mass | [11][42] | 24 px | 2 (none, full beard) | 3 | 4 |
| 5 | Glasses | [40][22][89] | 24 px if the frame is 1-2 px | 2 (none, bold frame) | 3 | 4 (incl. sunglasses, with care [41]) |
| 6 | Face shape (round, oval, angular) | [5] vs low sensitivity [39] | 32 px | 2 | 3 | 3 |
| 7 | Eyebrow thickness | [73][39][50] | 48 px | 1 (fixed) | 2 | 3 |
| 8 | Eye colour, eye shape | [39] | 96 px | 1 (fixed) | 1-2 | 3-4 |
| 9 | Small accessories (earrings, headphones, pins) | none (Inference) | 64 px | 0 | 2 | 3 |
| n/a | Skin tone (representation, not identity code) | [36][39][68][67] | 24 px | render 5-6; count as about 3 discriminable groups | 6 | 6-10 |
| n/a | Expression | [30][33][122] | 64 px | fixed | fixed | fixed |

### Channels reserved for meaning vs for identity

- **Meaning (encoding group, role, status):** one large, separable colour region, such as the scarf, the top, or a background disc or ring, with at most 7 categories (prefer 5 or 6), colour-blind safe and doubled by a second cue [27][28][29]. A second meaning channel, if needed, should be a small badge shape or text, which is outside the face. Scarf pattern can carry a secondary meaning only at 64 px and above, and must never be the only carrier.
- **Identity:** hair or headwear silhouette, hair colour, facial hair, glasses, face shape, plus brows, eyes and accessories at larger sizes. Use the top colour as identity only if the scarf or ring carries meaning.
- **Never meaning:** hair (it is the main identity carrier, it triggers gender categorisation [136], and changing it breaks recognition [21]), skin tone [36][116], face shape, expression [33], cultural or religious headwear.
- **Change rule:** a meaning channel may change when the person's group changes. An identity channel never changes after first assignment [21][40][1].
- **Distance rule:** any two people must differ in at least 2 identity dimensions visible at the smallest rendered size. This is an estimate of the margin, based on big-picture comparison errors [1] and holistic fusion of near-identical part sets [5]; it should be validated in the harness.

### Capacity estimate (Estimate, not a finding)

The estimate assumes independent, uniformly sampled levels, with no perceptual interaction between dimensions. Interaction would lower the effective count. A "near-duplicate" is a pair that differs in only one dimension.

| Render size | Identity code | Combinations | Identical pairs among 1,000 hashed people | One-feature-apart pairs | Largest code with min distance 2 (assigned) |
|---|---|---|---|---|---|
| 24-32 px | silhouette 10 × hair colour 6 × skin groups 3 × facial hair 2 × glasses 2 × face shape 2 | 1,440 | ~347 | ~6,600 | ≤144 |
| 24-32 px, plus top colour 8 as identity | as above × 8 | 11,520 | ~43 | ~1,100 | ≤1,152 (reachable with a checksum-style code) |
| 48 px | 10 × 6 × 5 × 3 × 3 × 3 × brows 2 | 16,200 | ~31 | ~770 | ≤1,620 |
| 96-128 px | 12 × 7 × 6 × 4 × 4 × 3 × brows 3 × eyes 3 × accessory 3 | ~653,000 | ~0.8 (P(none) ≈ 0.47) | ~28 | ≤54,000 |

Readings of the table (Estimate):
- With hashing at 24-32 px, the first identical pair is likely (50%) at about 45 people. With top colour as an identity channel it is likely at about 126 people.
- In a view showing 30 avatars together (435 pairs), expect about 6 near-duplicate or identical pairs on screen at 24-32 px without top colour, and about 1 with it.
- "≥1,000 clearly distinguishable faces" is achievable at 96-128 px with hashing. At 24-32 px it is achievable only by (a) using top colour as identity and meaning elsewhere, (b) assigning codes per population with a minimum distance of 2, and (c) still showing the name.
- Pairs that differ in two features are an estimate of "clearly distinct", not a measured threshold.

## Open questions

1. What minimum number of differing features (Hamming distance), at each render size, gives near-perfect "same or different" judgements for cartoon busts? This needs a small matching study, or a perceptual-distance proxy validated against one.
2. Is a hair-or-headwear silhouette at 24 px as dominant for cartoon busts as head outline is for photographs [5]? No study of cartoons at these sizes was found (one search).
3. How strongly do flat cartoon faces engage holistic processing? The evidence is mixed: holistic effects are larger for low spatial frequencies [77], while flat or schematic faces seem to be processed more analytically [19][20].
4. Does hair colour separate from meaning colours (scarf or ring) for colour-blind viewers at 24 px? Simulate with [114] and test.
5. Does the other-race effect apply to cartoon avatars, and does the choice of skin-tone scale (5 emoji steps vs 10 Monk shades) change distinguishability or perceived inclusivity? Untested; [119] is the nearest work.
6. Can population-aware allocation coexist with sigilsmith's stateless, deterministic key-to-image design? For example, use a stable registry only for the identity code and keep rendering deterministic. This is an architecture question for issue #27.
7. Possible use of the `facewise` package: check that generated avatars are still detected as faces at each size, as a crude "reads as a face" test. Untested; it measures machine detection, not human perception.

## What could not be verified

- Read from a machine summary (TLDR) or title only: Costen et al. 1996 [7], Näsänen [84], Gold et al. [85], Calder and Young [120], Tversky and Baratz [96], Lee et al. 2003 [104], Jenkins et al. 2011 [126], Megreya and Burton [55], Halsey and Chapanis [99], Garner and Felfoldy [57], Maurer et al. [51], O'Toole et al. [118], Tanaka et al. 2004 [117], Rhodes and Jeffery [45], McKone and Yovel [138].
- Taken from secondary descriptions: Harmon's 16 × 16 result and Davies et al.'s 47% vs 90% (via Sinha et al.); Sinha and Poggio (via Toseeb et al.); the hairstyle detail in MacLin and Malpass (via Levin and Banaji and my recollection); the about 5% naming of feature composites (search snippet of Frowd et al.); the mask finding (search snippet of Carragher and Hancock); the hat in Cutler et al. (my recollection).
- Practice sources are not evidence: the TF2 paper describes art direction, not an experiment [64]; the practitioner essay was seen only as a search snippet [65]; the Monk scale source is a company blog [67].
- No study was found (searches run): distinguishability of procedurally generated cartoon avatars or identicon faces at small sizes; hats isolated as a factor in face matching; the other-race effect with flat cartoon avatars; a published GDC talk on Overwatch silhouettes; holistic processing specifically in cartoon faces (only schematic faces [20]).
- The 45% face-to-box ratio, the pixel thresholds for cartoons, the level counts and the capacity table are my estimates.

## REFERENCES

1. [sigilsmith research. Identity, images and memory: background research for sigilsmith. docs/research/identity-and-images.md; 2026.](../identity-and-images.md)
2. [Ellis HD, Shepherd JW, Davies GM. Identification of Familiar and Unfamiliar Faces from Internal and External Features: Some Implications for Theories of Face Recognition. Perception. 1979;8(4):431-439.](https://doi.org/10.1068/p080431)
3. [Young AW, Hay DC, McWeeny KH, Flude BM, Ellis AW. Matching Familiar and Unfamiliar Faces on Internal and External Features. Perception. 1985;14(6):737-746.](https://doi.org/10.1068/p140737)
4. [Bonner L, Burton AM, Bruce V. Getting to know you: How we learn new faces. Visual Cognition. 2003;10(5):527-536.](https://doi.org/10.1080/13506280244000168)
5. [Haig ND. Exploring Recognition with Interchanged Facial Features. Perception. 1986;15(3):235-247.](https://doi.org/10.1068/p150235)
6. [Costen NP, Parker DM, Craw I. Spatial Content and Spatial Quantisation Effects in Face Recognition. Perception. 1994;23(2):129-146.](https://doi.org/10.1068/p230129)
7. [Costen NP, Parker DM, Craw I. Effects of high-pass and low-pass spatial filtering on face identification. Perception & Psychophysics. 1996;58(4):602-612.](https://doi.org/10.3758/bf03213093)
8. [Bachmann T. Identification of spatially quantised tachistoscopic images of faces: How many pixels does it take to carry identity? The European Journal of Cognitive Psychology. 1991;3(1):87-103.](https://doi.org/10.1080/09541449108406221)
9. [Bindemann M, Attard-Johnson J, Leach A, Johnston R. The Effect of Image Pixelation on Unfamiliar‐Face Matching. Applied Cognitive Psychology. 2013;27(6):707-717.](https://doi.org/10.1002/acp.2970)
10. [Yip AW, Sinha P. Contribution of Color to Face Recognition. Perception. 2002;31(8):995-1003.](https://doi.org/10.1068/p3376)
11. [Bruce V, Hanna E, Dench N, Healey PGT, Burton AM. The importance of ‘mass’ in line drawings of faces. Applied Cognitive Psychology. 1992;6(7):619-628.](https://doi.org/10.1002/acp.2350060705)
12. [Tanaka JW, Farah MJ. Parts and Wholes in Face Recognition. The Quarterly Journal of Experimental Psychology Section A. 1993;46(2):225-245.](https://doi.org/10.1080/14640749308401045)
13. [Young AW, Hellawell DJ, Hay DC. Configurational Information in Face Perception. Perception. 1987;16(6):747-759.](https://doi.org/10.1068/p160747)
14. [Rossion B. The composite face illusion: A whole window into our understanding of holistic face perception. Visual Cognition. 2013;21(2):139-253.](https://doi.org/10.1080/13506285.2013.772929)
15. [Ellis HD, Davies GM, Shepherd JW. A Critical Examination of the Photofit System For Recalling Faces. Ergonomics. 1978;21(4):297-307.](https://doi.org/10.1080/00140137808931726)
16. [Frowd CD, Erickson WB, Lampinen JM, Skelton FC, McIntyre AH, Hancock PJB. A decade of evolving composites: regression- and meta-analysis. J Forensic Pract. 2015;17(4):319-334.](https://doi.org/10.1108/JFP-08-2014-0025)
17. [Cabeza R, Kato T. Features are Also Important: Contributions of Featural and Configural Processing to Face Recognition. Psychological Science. 2000;11(5):429-433.](https://doi.org/10.1111/1467-9280.00283)
18. [Leder H, Bruce V. When Inverted Faces are Recognized: The Role of Configural Information in Face Recognition. The Quarterly Journal of Experimental Psychology Section A. 2000;53(2):513-536.](https://doi.org/10.1080/713755889)
19. [Zhao M, Bülthoff HH, Bülthoff I. A shape-based account for holistic face processing. Journal of Experimental Psychology Learning Memory and Cognition. 2016;42(4):584-597.](https://doi.org/10.1037/xlm0000185)
20. [Cheng XJ, Little DR. Second-order facial features are processed analytically in composite faces. Attention Perception & Psychophysics. 2025;87(8):2388-2416.](https://doi.org/10.3758/s13414-025-03144-0)
21. [Toseeb U, Keeble DRT, Bryant E. The Significance of Hair for Face Recognition. PLoS ONE. 2012;7(3):e34144.](https://doi.org/10.1371/journal.pone.0034144)
22. [Righi G, Peissig JJ, Tarr MJ. Recognizing disguised faces. Visual Cognition. 2012;20(2):143-169.](https://doi.org/10.1080/13506285.2012.654624)
23. [De Soete G, De Corte W. On the Perceptual Salience of Features of Chernoff Faces for Representing Multivariate Data. Applied Psychological Measurement. 1985;9(3):275-280.](https://doi.org/10.1177/014662168500900305)
24. [Chernoff H, Rizvi MH. Effect on Classification Error of Random Permutations of Features in Representing Multivariate Data by Faces. Journal of the American Statistical Association. 1975;70(351a):548-554.](https://doi.org/10.1080/01621459.1975.10482470)
25. [Morris C, Ebert DS, Rheingans PL. Experimental analysis of the effectiveness of features in Chernoff faces. Proceedings of SPIE, the International Society for Optical Engineering/Proceedings of SPIE. 2000;3905:12-17.](https://doi.org/10.1117/12.384865)
26. [Nothdurft HC. Faces and Facial Expressions do not Pop Out. Perception. 1993;22(11):1287-1298.](https://doi.org/10.1068/p221287)
27. [Healey CG. Choosing effective colours for data visualization. Proceedings of IEEE Visualization '96. 1996:263-270.](https://doi.org/10.1109/visual.1996.568118)
28. [Okabe M, Ito K. Color Universal Design (CUD): how to make figures and presentations that are friendly to colorblind people. Web page; n.d.](https://jfly.uni-koeln.de/color/)
29. [Birch J. Worldwide prevalence of red-green color deficiency. Journal of the Optical Society of America A. 2012;29(3):313-320.](https://doi.org/10.1364/josaa.29.000313)
30. [Redfern AS, Benton CP. Expressive Faces Confuse Identity. i-Perception. 2017;8(5):2041669517731115.](https://doi.org/10.1177/2041669517731115)
31. [Bruce V. Changing faces: Visual and non‐visual coding processes in face recognition. British Journal of Psychology. 1982;73(1):105-116.](https://doi.org/10.1111/j.2044-8295.1982.tb01795.x)
32. [Ganel T, Goshen-Gottstein Y. Effects of Familiarity on the Perceptual Integrality of the Identity and Expression of Faces: The Parallel-Route Hypothesis Revisited. Journal of Experimental Psychology Human Perception & Performance. 2004;30(3):583-597.](https://doi.org/10.1037/0096-1523.30.3.583)
33. [Willis J, Todorov A. First Impressions: Making Up Your Mind After a 100-Ms Exposure to a Face. Psychological Science. 2006;17(7):592-598.](https://doi.org/10.1111/j.1467-9280.2006.01750.x)
34. [Said CP, Sebe N, Todorov A. Structural resemblance to emotional expressions predicts evaluation of emotionally neutral faces. Emotion. 2009;9(2):260-264.](https://doi.org/10.1037/a0014681)
35. [Meissner CA, Brigham JC. Thirty years of investigating the own-race bias in memory for faces: A meta-analytic review. Psychology Public Policy and Law. 2001;7(1):3-35.](https://doi.org/10.1037/1076-8971.7.1.3)
36. [Levin DT, Banaji MR. Distortions in the perceived lightness of faces: The role of race categories. Journal of Experimental Psychology General. 2006;135(4):501-512.](https://doi.org/10.1037/0096-3445.135.4.501)
37. [MacLin OH, Malpass RS. Racial categorization of faces: The ambiguous race face effect. Psychology Public Policy and Law. 2001;7(1):98-118.](https://doi.org/10.1037/1076-8971.7.1.98)
38. [MacLin OH, Malpass RS. The Ambiguous-Race Face Illusion. Perception. 2003;32(2):249-252.](https://doi.org/10.1068/p5046)
39. [Abudarham N, Yovel G. Reverse engineering the face space: Discovering the critical features for face identification. Journal of Vision. 2016;16(3):40.](https://doi.org/10.1167/16.3.40)
40. [Kramer RSS, Ritchie KL. Disguising Superman: How Glasses Affect Unfamiliar Face Matching. Applied Cognitive Psychology. 2016;30(6):841-845.](https://doi.org/10.1002/acp.3261)
41. [Graham DL, Ritchie KL. Making a Spectacle of Yourself: The Effect of Glasses and Sunglasses on Face Perception. Perception. 2019;48(6):461-470.](https://doi.org/10.1177/0301006619844680)
42. [Patterson KE, Baddeley A. When face recognition fails. Journal of Experimental Psychology Human Learning & Memory. 1977;3(4):406-417.](https://doi.org/10.1037/0278-7393.3.4.406)
43. [Sinha P, Balas B, Ostrovsky Y, Russell R. Face Recognition by Humans: Nineteen Results All Computer Vision Researchers Should Know About. Proceedings of the IEEE. 2006;94(11):1948-1962.](https://doi.org/10.1109/jproc.2006.884093)
44. [Valentine T. A Unified Account of the Effects of Distinctiveness, Inversion, and Race in Face Recognition. The Quarterly Journal of Experimental Psychology Section A. 1991;43(2):161-204.](https://doi.org/10.1080/14640749108400966)
45. [Rhodes G, Jeffery L. Adaptive norm-based coding of facial identity. Vision Research. 2006;46(18):2977-2987.](https://doi.org/10.1016/j.visres.2006.03.002)
46. [Light LL, Kayra-Stuart F, Hollander S. Recognition memory for typical and unusual faces. Journal of Experimental Psychology Human Learning & Memory. 1979;5(3):212-228.](https://doi.org/10.1037/0278-7393.5.3.212)
47. [Brennan SE. Caricature Generator: The Dynamic Exaggeration of Faces by Computer. Leonardo. 1985;18(3):170-178.](https://doi.org/10.2307/1578048)
48. [Rhodes G, Brennan SE, Carey S. Identification and ratings of caricatures: Implications for mental representations of faces. Cognitive Psychology. 1987;19(4):473-497.](https://doi.org/10.1016/0010-0285(87)90016-8)
49. [Davies GM, Ellis HD, Shepherd J. Cue Saliency in Faces as Assessed by the ‘Photofit’ Technique. Perception. 1977;6(3):263-269.](https://doi.org/10.1068/p060263)
50. [Haig ND. How Faces Differ—A New Comparative Technique. Perception. 1985;14(5):601-615.](https://doi.org/10.1068/p140601)
51. [Maurer D, Le Grand R, Mondloch CJ. The many faces of configural processing. Trends in Cognitive Sciences. 2002;6(6):255-260.](https://doi.org/10.1016/s1364-6613(02)01903-4)
52. [Yin RK. Looking at upside-down faces. Journal of Experimental Psychology. 1969;81(1):141-145.](https://doi.org/10.1037/h0027474)
53. [Bruce V, Young AW. Understanding face recognition. British Journal of Psychology. 1986;77(3):305-327.](https://doi.org/10.1111/j.2044-8295.1986.tb02199.x)
54. [Hancock PJB, Bruce V, Burton AM. Recognition of unfamiliar faces. Trends in Cognitive Sciences. 2000;4(9):330-337.](https://doi.org/10.1016/s1364-6613(00)01519-9)
55. [Megreya AM, Burton AM. Unfamiliar faces are not faces: Evidence from a matching task. Memory & Cognition. 2006;34(4):865-876.](https://doi.org/10.3758/bf03193433)
56. [Miller GA. The magical number seven, plus or minus two: Some limits on our capacity for processing information. Psychological Review. 1956;63(2):81-97.](https://doi.org/10.1037/h0043158)
57. [Garner WR, Felfoldy GL. Integrality of stimulus dimensions in various types of information processing. Cognitive Psychology. 1970;1(3):225-241.](https://doi.org/10.1016/0010-0285(70)90016-2)
58. [Chernoff H. The Use of Faces to Represent Points in K-Dimensional Space Graphically. Journal of the American Statistical Association. 1973;68(342):361-368.](https://doi.org/10.1080/01621459.1973.10482434)
59. [Borgo R, Kehrer J, Chung DHS, Maguire E, Laramee RS, Hauser H, et al. Glyph-based visualization: foundations, design guidelines, techniques and applications. Eurographics 2013 State of the Art Reports. 2013:39-63.](https://doi.org/10.2312/conf/eg2013/stars/039-063)
60. [Mori M, MacDorman KF, Kageki N. The Uncanny Valley (From the Field). IEEE Robotics & Automation Magazine. 2012;19(2):98-100.](https://doi.org/10.1109/mra.2012.2192811)
61. [Kätsyri J, Förger K, Mäkäräinen M, Takala T. A review of empirical evidence on different uncanny valley hypotheses: support for perceptual mismatch as one road to the valley of eeriness. Frontiers in Psychology. 2015;6:390.](https://doi.org/10.3389/fpsyg.2015.00390)
62. [Glocker ML, Langleben DD, Ruparel K, Loughead J, Gur RC, Sachser N. Baby Schema in Infant Faces Induces Cuteness Perception and Motivation for Caretaking in Adults. Ethology. 2009;115(3):257-263.](https://doi.org/10.1111/j.1439-0310.2008.01603.x)
63. [Martelli M, Majaj NJ, Pelli DG. Are faces processed like words? A diagnostic test for recognition by parts. Journal of Vision. 2005;5(1):6.](https://doi.org/10.1167/5.1.6)
64. [Mitchell JL, Francke M, Eng D. Illustrative rendering in Team Fortress 2. International Symposium on Non-Photorealistic Animation and Rendering (NPAR). 2007:71-76.](https://doi.org/10.1145/1274871.1274883)
65. [Character readability in Team Fortress 2 and Overwatch. Medium (practitioner essay); undated.](https://medium.com/@xavierck/character-readability-in-team-fortress-2-and-overwatch-68c41d454465)
66. [Fitzpatrick TB. The Validity and Practicality of Sun-Reactive Skin Types I Through VI. Archives of Dermatology. 1988;124(6):869-871.](https://doi.org/10.1001/archderm.1988.01670060015008)
67. [Google. A closer look at the research to help AI see more skin tones (Monk Skin Tone Scale). Google blog; n.d.](https://blog.google/technology/research/ai-monk-scale-skin-tone-story/)
68. [Unicode Consortium. Unicode Technical Standard #51: Unicode Emoji, revision 31 (version 18.0). 2026. Sections on emoji modifiers and hair components.](https://www.unicode.org/reports/tr51/)
69. [Megreya AM, Bindemann M. Revisiting the Processing of Internal and External Features of Unfamiliar Faces: The Headscarf Effect. Perception. 2009;38(12):1831-1848.](https://doi.org/10.1068/p6385)
70. [Fraser IH, Craig G, Parker DM. Reaction Time Measures of Feature Saliency in Schematic Faces. Perception. 1990;19(5):661-673.](https://doi.org/10.1068/p190661)
71. [Schyns PG, Bonnar L, Gosselin F. Show Me the Features! Understanding Recognition From the Use of Visual Information. Psychological Science. 2002;13(5):402-409.](https://doi.org/10.1111/1467-9280.00472)
72. [Peterson M, Eckstein MP. Looking just below the eyes is optimal across face recognition tasks. Proceedings of the National Academy of Sciences. 2012;109(48):E3314-E3323.](https://doi.org/10.1073/pnas.1214269109)
73. [Sadr J, Jarudi IN, Sinha P. The Role of Eyebrows in Face Recognition. Perception. 2003;32(3):285-293.](https://doi.org/10.1068/p5027)
74. [Abudarham N, Shkiller L, Yovel G. Critical features for face recognition. Cognition. 2018;182:73-83.](https://doi.org/10.1016/j.cognition.2018.09.002)
75. [Sinha P, Poggio T. I think I know that face. Nature. 1996;384(6608):404.](https://doi.org/10.1038/384404a0)
76. [Carey S, Diamond R. From Piecemeal to Configurational Representation of Faces. Science. 1977;195(4275):312-314.](https://doi.org/10.1126/science.831281)
77. [Goffaux V, Rossion B. Faces are "spatial"--holistic face perception is supported by low spatial frequencies. Journal of Experimental Psychology Human Perception & Performance. 2006;32(4):1023-1039.](https://doi.org/10.1037/0096-1523.32.4.1023)
78. [Richler JJ, Gauthier I. A meta-analysis and review of holistic face processing. Psychological Bulletin. 2014;140(5):1281-1302.](https://doi.org/10.1037/a0037004)
79. [Hole GJ, George PA, Eaves K, Rasek A. Effects of Geometric Distortions on Face-Recognition Performance. Perception. 2002;31(10):1221-1240.](https://doi.org/10.1068/p3252)
80. [Gilad-Gutnick S, Harmatz ES, Tsourides K, Yovel G, Sinha P. Recognizing Facial Slivers. Journal of Cognitive Neuroscience. 2018;30(7):951-962.](https://doi.org/10.1162/jocn_a_01265)
81. [Hagen MA, Perkins DN. A Refutation of the Hypothesis of the Superfidelity of Caricatures Relative to Photographs. Perception. 1983;12(1):55-61.](https://doi.org/10.1068/p120055)
82. [Harmon LD. The Recognition of Faces. Scientific American. 1973;229(5):70-82.](https://doi.org/10.1038/scientificamerican1173-70)
83. [Harmon LD, Julesz B. Masking in Visual Recognition: Effects of Two-Dimensional Filtered Noise. Science. 1973;180(4091):1194-1197.](https://doi.org/10.1126/science.180.4091.1194)
84. [Näsänen R. Spatial frequency bandwidth used in the recognition of facial images. Vision Research. 1999;39(23):3824-3833.](https://doi.org/10.1016/s0042-6989(99)00096-6)
85. [Gold JM, Bennett PJ, Sekuler AB. Identification of band-pass filtered letters and faces by human and ideal observers. Vision Research. 1999;39(21):3537-3560.](https://doi.org/10.1016/s0042-6989(99)00080-2)
86. [Burton AM, Wilson S, Cowan M, Bruce V. Face Recognition in Poor-Quality Video: Evidence From Security Surveillance. Psychological Science. 1999;10(3):243-248.](https://doi.org/10.1111/1467-9280.00144)
87. [Lander K, Bruce V, Hill H. Evaluating the effectiveness of pixelation and blurring on masking the identity of familiar faces. Applied Cognitive Psychology. 2001;15(1):101-116.](https://doi.org/10.1002/1099-0720(200101/02)15:1<101::aid-acp697>3.0.co;2-7)
88. [Loftus GR, Harley EM. Why is it easier to identify someone close than far away? Psychonomic Bulletin & Review. 2005;12(1):43-65.](https://doi.org/10.3758/bf03196348)
89. [Dakin SC, Watt RJ. Biological "bar codes" in human faces. Journal of Vision. 2009;9(4):2.](https://doi.org/10.1167/9.4.2)
90. [Torralba A. How many pixels make an image? Visual Neuroscience. 2009;26(1):123-131.](https://doi.org/10.1017/s0952523808080930)
91. [Chen H, Russell R, Nakayama K, Livingstone M. Crossing the 'uncanny valley': adaptation to cartoon faces can influence perception of human faces. Perception. 2010;39(3):378-386.](https://doi.org/10.1068/p6492)
92. [Benson PJ, Perrett DI. Perception and recognition of photographic quality facial caricatures: Implications for the recognition of natural images. The European Journal of Cognitive Psychology. 1991;3(1):105-135.](https://doi.org/10.1080/09541449108406222)
93. [Lee K, Byatt G, Rhodes G. Caricature Effects, Distinctiveness, and Identification: Testing the Face-Space Framework. Psychological Science. 2000;11(5):379-385.](https://doi.org/10.1111/1467-9280.00274)
94. [Rhodes G, Byatt G, Tremewan T, Kennedy A. Facial Distinctiveness and the Power of Caricatures. Perception. 1997;26(2):207-223.](https://doi.org/10.1068/p260207)
95. [Stevenage SV. Can caricatures really produce distinctiveness effects? British Journal of Psychology. 1995;86(1):127-146.](https://doi.org/10.1111/j.2044-8295.1995.tb02550.x)
96. [Tversky B, Baratz D. Memory for faces: Are caricatures better than photographs? Memory & Cognition. 1985;13(1):45-49.](https://doi.org/10.3758/bf03198442)
97. [Davies GM, Ellis HD, Shepherd J. Face recognition accuracy as a function of mode of representation. Journal of Applied Psychology. 1978;63(2):180-187.](https://doi.org/10.1037/0021-9010.63.2.180)
98. [Pollack I, Ficks L. Information of Elementary Multidimensional Auditory Displays. The Journal of the Acoustical Society of America. 1954;26(2):155-158.](https://doi.org/10.1121/1.1907300)
99. [Halsey RM, Chapanis A. On the Number of Absolutely Identifiable Spectral Hues. Journal of the Optical Society of America. 1951;41(12):1057-1058.](https://doi.org/10.1364/josa.41.001057)
100. [Sirovich L, Kirby MJL. Low-dimensional procedure for the characterization of human faces. Journal of the Optical Society of America A. 1987;4(3):519-524.](https://doi.org/10.1364/josaa.4.000519)
101. [Meytlis M, Sirovich L. On the Dimensionality of Face Space. IEEE Transactions on Pattern Analysis and Machine Intelligence. 2007;29(7):1262-1267.](https://doi.org/10.1109/tpami.2007.1033)
102. [Chang L, Tsao DY. The Code for Facial Identity in the Primate Brain. Cell. 2017;169(6):1013-1028.e14.](https://doi.org/10.1016/j.cell.2017.05.011)
103. [Jenkins R, Dowsett AJ, Burton AM. How many faces do people know? Proceedings of the Royal Society B Biological Sciences. 2018;285(1888):20181319.](https://doi.org/10.1098/rspb.2018.1319)
104. [Lee MD, Butavicius M, Reilly RE. Visualizations of binary data: A comparative evaluation. International Journal of Human-Computer Studies. 2003;59(5):569-602.](https://doi.org/10.1016/s1071-5819(03)00082-x)
105. [Schweinberger SR, Soukup GR. Asymmetric relationships among perceptions of facial identity, emotion, and facial speech. Journal of Experimental Psychology Human Perception & Performance. 1998;24(6):1748-1765.](https://doi.org/10.1037/0096-1523.24.6.1748)
106. [Maguire E, Rocca-Serra P, Sansone S, Davies J, Chen M. Taxonomy-Based Glyph Design—with a Case Study on Visualizing Workflows of Biological Experiments. IEEE Transactions on Visualization and Computer Graphics. 2012;18(12):2603-2612.](https://doi.org/10.1109/tvcg.2012.271)
107. [Mackinlay JD. Automating the design of graphical presentations of relational information. ACM Transactions on Graphics. 1986;5(2):110-141.](https://doi.org/10.1145/22949.22950)
108. [Russell R, Sinha P, Biederman I, Nederhouser M. Is Pigmentation Important for Face Recognition? Evidence from Contrast Negation. Perception. 2006;35(6):749-759.](https://doi.org/10.1068/p5490)
109. [Kemp RI, Pike GE, White P, Musselman A. Perception and Recognition of Normal and Negative Faces: The Role of Shape from Shading and Pigmentation Cues. Perception. 1996;25(1):37-52.](https://doi.org/10.1068/p250037)
110. [Szafir DA. Modeling Color Difference for Visualization Design. IEEE Transactions on Visualization and Computer Graphics. 2017;24(1):392-401.](https://doi.org/10.1109/tvcg.2017.2744359)
111. [Boynton RM, Olson CX. Locating basic colors in the OSA space. Color Research & Application. 1987;12(2):94-105.](https://doi.org/10.1002/col.5080120209)
112. [Heer J, Stone M. Color naming models for color selection, image editing and palette design. CHI Conference on Human Factors in Computing Systems. 2012:1007-1016.](https://doi.org/10.1145/2207676.2208547)
113. [Glasbey C, van der Heijden G, Toh VFK, Gray A. Colour displays for categorical images. Color Res Appl. 2007;32(4):304-309.](https://doi.org/10.1002/col.20327)
114. [Brettel H, Viénot F, Mollon JD. Computerized simulation of color appearance for dichromats. Journal of the Optical Society of America A. 1997;14(10):2647-2655.](https://doi.org/10.1364/josaa.14.002647)
115. [Levin DT. Race as a visual feature: Using visual search and perceptual discrimination tasks to understand face categories and the cross-race recognition deficit. Journal of Experimental Psychology General. 2000;129(4):559-574.](https://doi.org/10.1037/0096-3445.129.4.559)
116. [Hugenberg K, Young SG, Bernstein MJ, Sacco DF. The categorization-individuation model: An integrative account of the other-race recognition deficit. Psychological Review. 2010;117(4):1168-1187.](https://doi.org/10.1037/a0020463)
117. [Tanaka JW, Kiefer M, Bukach CM. A holistic account of the own-race effect in face recognition: evidence from a cross-cultural study. Cognition. 2004;93(1):B1-B9.](https://doi.org/10.1016/j.cognition.2003.09.011)
118. [O’Toole AJ, Deffenbacher KA, Valentin D, Abdi H. Structural aspects of face recognition and the other-race effect. Memory & Cognition. 1994;22(2):208-224.](https://doi.org/10.3758/bf03208892)
119. [Do TD, Zelenty S, González-Franco M, McMahan RP. VALID: a perceptually validated Virtual Avatar Library for Inclusion and Diversity. Frontiers in Virtual Reality. 2023;4:1248915.](https://doi.org/10.3389/frvir.2023.1248915)
120. [Calder AJ, Young AW. Understanding the recognition of facial identity and facial expression. Nature reviews. Neuroscience. 2005;6(8):641-651.](https://doi.org/10.1038/nrn1724)
121. [Kaufmann JM, Schweinberger SR. Expression Influences the Recognition of Familiar Faces. Perception. 2004;33(4):399-408.](https://doi.org/10.1068/p5083)
122. [Miller HJ, Thebault-Spieker J, Chang S, Johnson IL, Terveen L, Hecht BJ. "Blissfully Happy" or "Ready to Fight": Varying Interpretations of Emoji. Proceedings of the International AAAI Conference on Web and Social Media (ICWSM). 2016;10(1):259-268.](https://doi.org/10.1609/icwsm.v10i1.14757)
123. [Cutler BL, Penrod S, Martens TK. The reliability of eyewitness identification: The role of system and estimator variables. Law and Human Behavior. 1987;11(3):233-258.](https://doi.org/10.1007/bf01044644)
124. [Noyes E, Jenkins R. Deliberate disguise in face identification. Journal of Experimental Psychology Applied. 2019;25(2):280-290.](https://doi.org/10.1037/xap0000213)
125. [Carragher DJ, Hancock PJB. Surgical face masks impair human face matching performance for familiar and unfamiliar faces. Cogn Res Princ Implic. 2020;5:59.](https://doi.org/10.1186/s41235-020-00258-x)
126. [Jenkins R, White D, Van Montfort X, Burton AM. Variability in photos of the same face. Cognition. 2011;121(3):313-323.](https://doi.org/10.1016/j.cognition.2011.08.001)
127. [Seyama J, Nagayama RS. The Uncanny Valley: Effect of Realism on the Impression of Artificial Human Faces. PRESENCE Virtual and Augmented Reality. 2007;16(4):337-351.](https://doi.org/10.1162/pres.16.4.337)
128. [MacDorman KF, Green RD, Ho C, Koch CT. Too real for comfort? Uncanny responses to computer generated faces. Computers in Human Behavior. 2009;25(3):695-710.](https://doi.org/10.1016/j.chb.2008.12.026)
129. [Zell E, Aliaga C, Jarabo A, Zibrek K, Gutiérrez D, McDonnell R, et al. To stylize or not to stylize? the effect of shape and material stylization on the perception of computer-generated faces. ACM Transactions on Graphics. 2015;34(6):1-12.](https://doi.org/10.1145/2816795.2818126)
130. [McDonnell R, Breidt M, Bülthoff HH. Render me real? investigating the effect of render style on the perception of animated virtual humans. ACM Transactions on Graphics. 2012;31(4):1-11.](https://doi.org/10.1145/2185520.2185587)
131. [Theeuwes J, Van der Stigchel S. Faces capture attention: Evidence from inhibition of return. Visual Cognition. 2006;13(6):657-665.](https://doi.org/10.1080/13506280500410949)
132. [Longmore CA, Liu CH, Young AW. Learning faces from photographs. Journal of Experimental Psychology Human Perception & Performance. 2008;34(1):77-100.](https://doi.org/10.1037/0096-1523.34.1.77)
133. [Hershler O, Hochstein S. At first sight: A high-level pop out effect for faces. Vision Research. 2005;45(13):1707-1724.](https://doi.org/10.1016/j.visres.2004.12.021)
134. [VanRullen R. On second glance: Still no high-level pop-out effect for faces. Vision Research. 2006;46(18):3017-3027.](https://doi.org/10.1016/j.visres.2005.07.009)
135. [Farzin F, Rivera SM, Whitney DC. Holistic crowding of Mooney faces. Journal of Vision. 2009;9(6):18.](https://doi.org/10.1167/9.6.18)
136. [Macrae CN, Martin DS. A boy primed Sue: feature‐based processing and person construal. European Journal of Social Psychology. 2007;37(5):793-805.](https://doi.org/10.1002/ejsp.406)
137. [Brown E, Perrett DI. What Gives a Face its Gender? Perception. 1993;22(7):829-840.](https://doi.org/10.1068/p220829)
138. [McKone E, Yovel G. Why does picture-plane inversion sometimes dissociate perception of features and spacing in faces, and sometimes not? Toward a new theory of holistic processing. Psychonomic Bulletin & Review. 2009;16(5):778-797.](https://doi.org/10.3758/pbr.16.5.778)
