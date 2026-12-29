#!/usr/bin/env python3
"""Build the GCSE Biology B2 past-paper video walkthroughs.

The "videos" play in the app (js/b2-videos.js): the question paper is shown with the whole question in view, a
fast-paced voice (the device's speech engine) works through it while the answer is handwritten onto the paper
(on the answer lines, in the blanks, as ticks in the tables, on the diagrams), then it explains WHY that is the
answer and ticks off every mark against the CCEA mark scheme, with a running score.

This file holds the scripts and builds the assets:
  parked/b2-videos/assets/pp/b2/<year>/pNN.webp   the question-paper pages, cropped to the answer-box area
  parked/b2-videos/js/b2-videos-data.js           B2VIDS: each video scene by scene, with its view box and the ink
                                                 to draw (all coordinates as fractions of the cropped page)
Usage:  python3 tools/b2_videos.py --pdf-dir <folder with the CCEA question-paper PDFs>
The PDFs (CCEA GCSE Double Award Science, Unit B2 Higher Tier) are not stored in the repo.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Parked outside the published folder until CCEA gives permission (see parked/b2-videos/README.md).
# To put the videos back on the site, set this to os.path.join(ROOT, 'further-maths').
SITE = os.path.join(ROOT, 'parked', 'b2-videos')
CROP = (0.06, 0.045, 0.945, 0.875)  # the bordered answer area of a CCEA page (x0, y0, x1, y1 as page fractions)

# S(label, page, anchor text, marks, spoken question, answer, mark-scheme points, why, ...)
#   write: what is handwritten on the paper (default: the answer split at ' · ' into one item per answer space)
#   w:     how to write it when the answer spaces are not plain lines: a list of ink operations (see ink() below)
#   fig:   (page, top, bottom) a figure on another page to look at while the question is read
def S(q, page, anchor, marks, ask, ans, ms, why, write=None, w=None, fig=None):
    return dict(q=q, pg=page, at=anchor, m=marks, ask=ask, ans=ans, ms=ms, why=why, write=write, w=w, fig=fig)
def C(q, marks, card, ask, ans, ms, why):  # a scene with no paper page (2024: mark scheme only)
    return dict(q=q, pg=0, card=card, m=marks, ask=ask, ans=ans, ms=ms, why=why)

V2026 = [
    S('1(a)(i)', 2, 'Name chamber A', 1, "Question one. Heart diagram. Name chamber A, which receives blood from the body.", "right atrium", ["right atrium [1]"],
      "Blood from the body returns through the vena cava, and the vena cava empties into the right atrium. Atria receive blood, ventricles pump it out. You must say right: left atrium gets blood from the lungs, so just atrium scores nothing."),
    S('1(a)(ii)', 2, 'Name blood vessels B and C', 3, "Name blood vessels B and C, and chamber D.", "aorta · pulmonary vein · left ventricle", ["B aorta [1]", "C pulmonary vein [1]", "D left ventricle [1]"],
      "B is the large arch leaving the top of the heart: the aorta, carrying oxygenated blood to the body. C enters the left side from the lungs: pulmonary veins bring oxygenated blood back. D is the chamber with the thickest wall, the left ventricle, because it pumps blood all round the body at high pressure."),
    S('1(b)(i)', 3, 'Complete the sentences by writing', 4, "Fill the gaps about the structure and function of blood vessels.", "Arteries · Arteries · veins · Capillaries", ["arteries [1]", "arteries; veins (either order) [2]", "capillaries [1]"],
      "Arteries carry blood away from the heart at high pressure, so they need thick walls of muscle and elastic fibres. Veins also have some muscle and elastic tissue, just much less. Capillaries are one cell thick and permeable, so substances can pass between the blood and the tissues.", w=[('blanks',)]),
    S('1(b)(ii)', 3, 'Give the function of valves', 1, "One vessel has valves. What do valves do?", "prevent the backflow of blood", ["prevent backflow of blood [1]"],
      "Veins carry blood at low pressure, so it could flow backwards. The valves shut if blood tries to flow the wrong way. The mark scheme word is backflow; 'control blood' is too vague. That's question one, nine out of nine."),
    S('2(a)(i)', 5, 'Name the risk factor that affects', 1, "Question two. Using the bar chart, which risk factor affects the highest percentage of adults?", "high cholesterol", ["high cholesterol [1]"],
      "The dark part of each bar is the percentage that HAVE the risk factor. High cholesterol has the longest dark section, about fifty percent, so it affects the most people.", fig=(4, 0.12, 0.9)),
    S('2(a)(ii)', 5, 'What percentage of the UK adult population has high', 1, "What percentage has high blood pressure?", "30", ["30 (%) [1]"],
      "Follow the end of the dark section for high blood pressure down to the scale: it stops at thirty. Read to the nearest gridline; the gridlines are every two percent.", fig=(4, 0.12, 0.9)),
    S('2(a)(iii)', 5, 'Give the percentage of the UK adult population that carry out', 2, "What percentage DO carry out the exercise recommendations? Show your working.", "34% do not. 100 − 34 = 66 · 66", ["34 (from graph) [1]", "100 − 34 = 66 [1]"],
      "This is the trap. The bar is labelled do NOT carry out the recommendations, and the dark part reads thirty-four. The question asks for the people who DO, so subtract from one hundred: sixty-six. Writing the thirty-four and the subtraction earns the first mark even if you slip later.", fig=(4, 0.12, 0.9)),
    S('2(a)(iv)', 5, 'Name one other risk factor', 1, "Name one other risk factor not shown on the chart.", "stress", ["stress / hereditary / alcohol / age [1]"],
      "Smoking, diabetes, being overweight and high cholesterol are already on the chart, so they can't score. Stress is a lifestyle factor on the specification; hereditary factors, alcohol or age also count."),
    S('2(b)(i)', 6, 'Name the two substances required for respiration', 2, "A coronary blood vessel is blocked. Which two substances needed for respiration can't reach the heart muscle?", "oxygen · glucose", ["oxygen [1]", "glucose [1]"],
      "Aerobic respiration is glucose plus oxygen giving carbon dioxide and water. Both reactants arrive in the blood, so a blocked coronary artery cuts off both. Carbon dioxide is a product, so it would score nothing."),
    S('2(b)(ii)', 6, 'Explain what happens to heart muscle cells', 1, "What happens to heart muscle cells if they cannot respire?", "they die", ["die [1]"],
      "Without respiration the cells get no energy, so they die. Dead heart muscle can't contract: that's a heart attack. One word does it."),
    S('2(c)', 6, 'Name one other medicine', 1, "Statins treat cardiovascular disease. Name one other medicine.", "aspirin", ["aspirin [1]"],
      "Statins lower blood cholesterol. Aspirin thins the blood, so clots are less likely to block an artery. A stent isn't a medicine, so it wouldn't count. Nine out of nine."),
    S('3(a)(i)', 7, 'Explain how cancer cells are produced', 1, "Question three. Explain how cancer cells are produced.", "by uncontrolled cell division", ["uncontrolled / abnormal cell division [1]"],
      "A mutation stops the cell controlling when it divides, so it keeps dividing by mitosis. Uncontrolled is the key word; just 'cell division' is normal growth and scores nothing."),
    S('3(a)(ii)', 7, 'Give two features of a malignant tumour', 2, "Give two features of a malignant tumour.", "it can spread around the body · it is not encapsulated", ["spread [1]", "not capsulated [1]"],
      "Malignant tumours have no capsule around them, so cells break off, travel in the blood and start secondary tumours: that spreading is what makes it cancer. Benign tumours are encapsulated and stay put.", write=['it can spread around the body', '⤵it is not encapsulated']),
    S('3(a)(iii)', 7, 'Name another type of tumour', 1, "Name another type of tumour.", "benign", ["benign [1]"],
      "The two types on the specification are benign and malignant, so the other one is benign."),
    S('3(a)(iv)', 7, 'Name the vaccine', 1, "Name the vaccine that helps prevent cervical cancer.", "HPV vaccine", ["HPV / human papillomavirus [1]"],
      "Human papilloma virus can cause cervical cancer, so vaccinating against HPV lowers the risk. It's given to teenagers before they could be exposed."),
    S('3(b)', 8, 'Complete the table below by writing a tick', 6, "Mitosis, meiosis or both? Tick one box for each statement.", "identical cells: mitosis · four cells: meiosis · diploid: mitosis · reduction division: meiosis · ova: meiosis · cell division: both", ["identical cells → mitosis only [1]", "four daughter cells → meiosis only [1]", "diploid cells → mitosis only [1]", "reduction division → meiosis only [1]", "produces ova → meiosis only [1]", "type of cell division → both [1]"],
      "Mitosis copies the chromosomes exactly: two identical, diploid cells. Meiosis halves the number, so it's a reduction division making four different haploid cells, which is how ova and sperm are made. Both are types of cell division. Two ticks on one row scores zero for that row.",
      w=[('tick', 'produces identical cells', 'True for only', 0), ('tick', 'produces four daughter cells', 'True for only', 1), ('tick', 'produces diploid cells', 'True for only', 0), ('tick', 'is a reduction division', 'True for only', 1), ('tick', 'produces ova', 'True for only', 1), ('tick', 'is a type of cell division', 'True for both', 0)]),
    S('4', 9, 'Describe and explain how sperm cells are adapted', 6, "Question four: the six-mark quality of written communication question. Sperm adaptations, then fertilisation.", "The sperm has a flagellum (tail) so it can swim to the egg. It contains many mitochondria to release energy for swimming. Its nucleus is haploid, with 23 chromosomes, half the number in a body cell. At fertilisation, in the oviduct, the sperm nucleus fuses with the egg nucleus to form a zygote, which is diploid with 46 chromosomes.",
      ["flagellum ✓", "for swimming ✓", "haploid nucleus / 23 chromosomes ✓", "mitochondria for energy ✓", "nuclei fuse ✓", "in the oviduct ✓", "forms a zygote ✓", "diploid / 46 chromosomes ✓", "5+ points, good spelling, scientific terms → Band A [5–6]"],
      "Every adaptation is paired with its reason, because the question says describe AND explain. The haploid point matters: two haploid gametes fuse to restore the diploid number. Eight indicative points are covered; Band A needs at least five, written in sentences with the proper terms like haploid, zygote and oviduct."),
    S('5(a)', 10, 'Explain why superbugs, like MRSA', 1, "Question five. Explain why superbugs like MRSA are difficult to get rid of.", "they are bacteria that are resistant to (many) antibiotics", ["bacterium that is resistant to some antibiotics [1]"],
      "A superbug is a bacterium that has become resistant to the antibiotics that would normally kill it, so treatments stop working. Saying 'they are immune' is not the right idea: immunity is about our white blood cells."),
    S('5(b)', 11, 'Complete the table below using only information', 5, "True, false or cannot tell, using only the bar chart.", "False · True · False · Cannot tell · True", ["False [1]", "True [1]", "False [1]", "Cannot tell [1]", "True [1]"],
      "Belfast's 2023 bar is higher than its 2020 bar, so it did NOT decrease: false. Northern's 2020 and 2023 bars are both about 0.067: true. In 2022 South Eastern is higher than Southern: false. 2019 isn't on the chart, so cannot tell. Add the four Belfast bars and the four Northern bars: Northern's total is bigger, so true.", fig=(10, 0.33, 0.9),
      w=[('tick', 'Belfast HSCT decreased from 2020', 'False', 0), ('tick', 'Northern HSCT was the same', 'True', 0), ('tick', 'Southern HSCT was higher than the South', 'False', 0), ('tick', 'the HSCTs was lower in 2019', 'Cannot', 0), ('tick', 'the Belfast HSCT was lower than the total level', 'True', 0)]),
    S('5(c)', 11, 'Some people do not use hand sanitiser', 3, "Some visitors don't use hand sanitiser. Describe and explain the likely effect on MRSA in hospitals.", "MRSA infection levels will increase. Bacteria on the visitors' hands are not killed, so they can be spread to patients, staff and surfaces.", ["increase in level of MRSA infection [1]", "bacteria on hands not killed [1]", "spread / transmitted to patients, staff, surfaces [1]"],
      "Describe means say what happens: infections go up. Explain means say why: sanitiser kills bacteria on hands, so without it the bacteria survive and are passed on by touch. Three separate points for three marks. Nine out of nine."),
    S('6(a)', 12, 'Name the type of enzyme', 1, "Question six, genetic engineering. Name the type of enzyme that cuts out the insulin gene.", "restriction enzyme", ["restriction (enzymes) [1]"],
      "Restriction enzymes cut DNA at specific base sequences, leaving sticky ends. Don't write ligase: ligase joins DNA, it doesn't cut it."),
    S('6(b)(i)', 13, 'Use the diagram opposite to describe', 3, "Describe what happens at steps one, two and three on the diagram.", "plasmid is removed from the bacterium · plasmid is cut open · human insulin gene is inserted into the plasmid", ["remove plasmid from bacterium [1]", "cut plasmid open [1]", "insulin gene inserted into plasmid [1]"],
      "Step one shows the small ring of DNA taken out of the bacterium. Step two shows the ring broken open; the same restriction enzyme is used, so the ends match the gene's sticky ends. Step three shows the gene slotted into the gap."),
    S('6(b)(ii)', 13, 'What bases must be present on the plasmid', 2, "The gene's sticky ends show T and G. Which bases on the plasmid join with them?", "A · C", ["A [1]", "C [1] (in this order)"],
      "Bases pair the same way every time: adenine with thymine, cytosine with guanine. So T needs A, and G needs C. They must be written in that order.", w=[('blanks',)]),
    S('6(c)', 14, 'Describe the processes that take place after Step 4', 2, "After the plasmid goes back into the bacterium, but before downstreaming, what happens?", "The bacterium multiplies and copies the plasmid. The bacteria then make insulin.", ["bacterium multiplies [1]", "plasmid multiplies", "insulin produced [1]"],
      "The modified bacteria are grown in a fermenter, where they divide rapidly, copying the plasmid each time. Every bacterium carries the gene, so every one makes human insulin. Downstreaming, purifying it, comes afterwards. Any two of the three points score."),
    S('6(d)', 14, 'Give one advantage of producing human insulin', 1, "Give one advantage of producing human insulin this way.", "large amounts can be made cheaply", ["large amounts / no animals / identical to human insulin / less immune response [1]"],
      "Bacteria reproduce so fast that huge quantities can be made. It's also genetically identical to human insulin, so there's less chance of an immune reaction, and no animals are needed. Any one. Nine out of nine."),
    S('7(a)(i)', 16, 'What is the relationship of individual 10', 1, "Question seven, the PKD pedigree. What is individual ten's relationship to individual one?", "granddaughter", ["granddaughter [1]"],
      "Individual ten is a circle, so female. She is a child of three and four, and three is a son of one and two. A daughter's child of your son is your granddaughter. 'Grandchild' isn't specific enough."),
    S('7(a)(ii)', 16, 'Give the genotype of individual 4', 1, "Individual four has normal kidney function. Give her genotype.", "dd", ["dd [1]"],
      "PKD is dominant, so anyone with even one D allele has the disease. Four doesn't have it, so she can't have a D: she must be little d, little d."),
    S('7(a)(iii)', 16, 'Give the term that describes the genotype', 1, "Give the term for that genotype.", "homozygous recessive", ["homozygous recessive [1]"],
      "Homo means same: two identical alleles. They are both the recessive allele. You need both words; homozygous alone could also mean DD."),
    S('7(b)', 17, 'Give the two possible genotypes of individual 5', 2, "Give the two possible genotypes of individual five.", "DD · Dd", ["Dd [1]", "DD [1]"],
      "Five has PKD, so he has at least one D. His parents, one and two, both have PKD and could both pass on D, or one could pass on d. Nothing in his family proves which, so both genotypes are possible.", fig=(16, 0.32, 0.6), w=[('blanks',)]),
    S('7(c)', 17, 'Draw a Punnett square', 4, "Draw a Punnett square for the offspring of individuals one and two.", "Gametes D, d × D, d → DD, Dd, Dd, dd", ["Punnett square drawn [1]", "parental gametes correct (each parent) [2]", "correct offspring [1]"],
      "First work out the parents. One and two both have PKD, but their daughter four is dd, so each parent must carry a little d. That makes both Dd. Their gametes are D or d, and the square gives DD, Dd, Dd and dd.", fig=(16, 0.32, 0.6),
      w=[('grid', 'Draw a Punnett square', 0.045, [['', 'D', 'd'], ['D', 'DD', 'Dd'], ['d', 'Dd', 'dd']])]),
    S('7(d)', 17, 'If individuals 6 and 7 have a child', 1, "If six and seven have a child, what's the probability it has PKD?", "0", ["none / zero / 0 % [1]"],
      "Six and seven both have normal kidneys, so both are dd. Every gamete carries little d, so no child can inherit a D. The probability is zero. Ten out of ten.", fig=(16, 0.32, 0.6)),
    S('8(a)(i)', 18, 'Describe two trends', 2, "Question eight, house sparrows. Describe two trends in the graph.", "From region A to C (cold to warm) the percentage of small sparrows increases. · The percentage of large sparrows decreases from A to C.", ["small sparrows increase A → C [1]", "large sparrows decrease A → C [1]"],
      "A trend sentence needs a direction and where it goes from and to. The dashed line for small sparrows rises from A to C; the solid line for large sparrows falls. One trend per line."),
    S('8(a)(ii)', 19, 'Region A has a very cold climate', 4, "Region A is very cold. Use natural selection to explain how the sparrows adapted there.", "In the cold, larger sparrows were more likely to survive because they lose heat less rapidly. They reproduced and passed on their genes for large size, so over generations most sparrows in region A became large.", ["larger ones survived in the cold [1]", "because they lost less heat [1]", "reproduced [1]", "passed on genes (for large size) [1]"],
      "The question tells you small sparrows lose heat faster and can die. So in the cold, the large ones survive; that's selection. Then they breed and pass on their genes, so the next generation is bigger. Survive, why, reproduce, pass on genes: one mark each."),
    S('8(b)', 19, 'Complete the sentences below by writing', 3, "Complete the sentences about natural selection.", "formation · species · extinct", ["evolution / formation [1]", "species [1]", "extinct [1]"],
      "Natural selection continuing for long enough can form a new species: that's evolution. If a species can't adapt fast enough to a change, every individual eventually dies out: it becomes extinct. Nine out of nine.", w=[('blanks',)]),
    S('9(a)(i)', 20, 'Name molecule X', 1, "Question nine. Name molecule X on the DNA strand.", "sugar (deoxyribose)", ["sugar (deoxyribose) [1]"],
      "The DNA backbone alternates phosphate and sugar. The pentagon shapes are the sugar, deoxyribose, and each base is attached to a sugar. The ovals are phosphates. X points to a pentagon."),
    S('9(a)(ii)', 20, 'Use the diagram to give one similarity', 2, "Give one similarity and one difference in the structure of the bases on this strand.", "A and G are the same length · A and G are longer than C and T", ["A and G same length / C and T same length [1]", "A/G longer than C/T [1]"],
      "Look at the boxes, not your memory. The A and G boxes are the same longer length; C and T are shorter. That's why A always pairs with T and C with G: a long base always pairs with a short one, so the helix stays the same width.", write=['A and G are the same length', '⤵A and G are longer than C and T']),
    S('9(b)(i)', 21, 'Name this hypothesis', 1, "Three bases code for one amino acid. Name this hypothesis.", "base triplet hypothesis", ["base triplet (in this order) [1]"],
      "Three bases form a triplet, and each triplet codes for one amino acid. The mark scheme wants the words base triplet in that order."),
    S('9(b)(ii)', 20, 'Use the diagram to give one similarity', 2, "Use the table to name the amino acid for each base sequence on the diagram.", "cysteine · methionine · isoleucine", ["all three correct [2]", "one or two correct [1]"],
      "Read the strand from the top in groups of three: A C G, then T A C, then T A A. In the table, ACG is cysteine, TAC is methionine and TAA is isoleucine. The last group, GTC, is glutamine, which matches the box already filled in: a good check you've grouped them correctly.",
      fig=(20, 0.06, 0.6), w=[('xy', 0.645, 0.218, 'cysteine'), ('xy', 0.645, 0.311, 'methionine'), ('xy', 0.645, 0.403, 'isoleucine')]),
    S('9(b)(iii)', 22, 'Name the amino acid coded for by this mutation', 2, "The first A is replaced by T. Name the new amino acid and give the effect.", "serine. The protein would be different (or not formed).", ["serine [1]", "protein not formed / different protein made [1]"],
      "The first triplet A C G becomes T C G, and the table says TCG codes for serine instead of cysteine. A different amino acid changes the sequence, so the protein folds differently or doesn't work. Eight out of eight: full paper, eighty out of eighty.", fig=(20, 0.06, 0.6)),
]

V2025 = [
    S('1(a)(i)', 2, 'Name organs A and B', 2, "Question one, circulation diagram. Name organs A and B.", "lungs · kidney", ["A lungs [1]", "B kidney [1]"],
      "A is joined to the heart by the pulmonary vein, and only the lungs connect to pulmonary vessels. B drains into the renal vein, and renal means kidney."),
    S('1(a)(ii)', 2, 'Draw an arrow in the empty box', 1, "Draw an arrow showing the direction of blood flow in the pulmonary vein.", "arrow down, lungs → heart", ["arrow pointing down beside pulmonary vein [1]"],
      "Veins carry blood towards the heart. The pulmonary vein goes from the lungs at the top down into the heart, so the arrow points down.", write=[], w=[('arrow', 0.776, 0.147)]),
    S('1(a)(iii)', 2, 'Name blood vessels C and D', 2, "Name blood vessels C and D.", "hepatic portal vein · vena cava", ["C hepatic portal vein [1]", "D vena cava [1]"],
      "C runs from the small intestine to the liver: the hepatic portal vein, carrying digested food for the liver to process. D carries blood from the body back up to the heart: the vena cava."),
    S('1(b)', 3, 'Which type of blood vessel', 2, "Which vessel has walls one cell thick, and which has valves?", "capillaries · veins", ["capillaries [1]", "veins [1]"],
      "Capillary walls are one cell thick so substances diffuse quickly between blood and tissues. Veins have valves because their blood is at low pressure and could flow backwards. Seven out of seven."),
    S('2(a)(i)', 4, 'Between which days', 1, "Question two, the uterus lining graph. Between which days does menstruation happen?", "1 · 5", ["1 and 5 [1]"],
      "Menstruation is the lining breaking down and being lost, so the thickness falls. On the graph that drop happens from day one to day five.", w=[('blanks',)]),
    S('2(a)(ii)', 4, 'Give the day when ovulation', 1, "Which day does ovulation usually happen?", "14", ["14 [1]"],
      "In a twenty-eight day cycle an egg is released half way through, on about day fourteen. It's a fact to learn rather than read from this graph.", w=[('blanks',)]),
    S('2(a)(iii)', 4, 'Describe what happens to the uterus lining after day 28', 1, "After day 28, with no fertilisation, what happens to the lining?", "it breaks down (is shed)", ["breaks down / decreases / sheds [1]"],
      "No embryo implants, so progesterone levels fall and the lining is no longer maintained. It breaks down: the next period, day one of the new cycle."),
    S('2(b)(i)', 5, 'Suggest one ethical reason', 1, "Suggest an ethical reason some people choose not to use contraception.", "religious beliefs", ["appropriate religious / moral reason [1]"],
      "Ethical means about beliefs of right and wrong. Some religions teach that contraception is wrong. Side effects would be a medical reason, not an ethical one, so it wouldn't score."),
    S('2(b)(ii)', 5, 'Name one STI caused by bacteria', 1, "Name one STI caused by bacteria.", "chlamydia", ["chlamydia / gonorrhoea / syphilis [1]"],
      "Chlamydia is the bacterial STI on the specification. It can cause infertility if it isn't treated with antibiotics."),
    S('2(b)(iii)', 5, 'Name one STI caused by viruses', 1, "Name one STI caused by a virus.", "HIV", ["AIDS / HIV / HPV / herpes [1]"],
      "HIV is a virus that destroys lymphocytes and leads to AIDS. HPV also counts. Six out of six."),
    S('3(a)', 6, 'Complete the sentences about some of the ways', 3, "Question three. Complete the sentences about body defences.", "barrier · trap · clotting", ["(physical) barrier [1]", "trap / filter / catch [1]", "clotting [1]"],
      "Unbroken skin is a physical barrier microbes can't get through. Mucus is sticky, so it traps bacteria before they reach the lungs. At a cut, blood clots: it stops bleeding and seals the gap so bacteria can't enter.", w=[('blanks',)]),
    S('3(b)(i)', 6, 'Name the chemicals produced by lymphocytes', 1, "Name the chemicals produced by lymphocytes.", "antibodies", ["antibody / antibodies [1]"],
      "Lymphocytes make antibodies that fit the antigens on the bacterium, making them clump together. Careful: antibiotics are medicines made by fungi. One letter of difference, zero marks."),
    S('3(b)(ii)', 7, 'Explain why', 3, "On a second infection there's a secondary response and no symptoms. Explain why.", "Memory lymphocytes remain in the blood after the first infection. They make antibodies much faster and in greater numbers, so the bacteria are destroyed before symptoms develop. The person is immune.", ["memory cells / lymphocytes ✓", "remain in the blood a long time ✓", "more antibodies ✓", "antibodies made faster ✓", "immune ✓ (any three [3])"],
      "The first infection makes memory lymphocytes that stay in the blood. Next time they recognise the antigen immediately, so antibodies are made faster and in larger amounts. The bacteria never multiply enough to cause symptoms. Any three of those points. Seven out of seven."),
    S('4', 8, 'Name the other two main chemicals', 6, "Question four, the six-mark written answer. Apart from carbon monoxide, name the two main chemicals in tobacco smoke and describe their effects.", "Tar causes bronchitis, narrowing the bronchi and bronchioles. Tar also causes emphysema: it damages the alveoli, reducing the surface area for gas exchange. Tar causes lung cancer through abnormal cell division. Nicotine is addictive and it increases the heart rate.",
      ["tar ✓", "bronchitis / narrowing of bronchi ✓", "emphysema / damaged alveoli ✓", "lung cancer ✓", "nicotine ✓", "addictive ✓", "affects heart rate ✓", "each effect linked to its chemical → Band A [5–6]"],
      "The three main chemicals are tar, nicotine and carbon monoxide; the question has used carbon monoxide. Each effect only scores when it's attached to the right chemical: tar for the lung diseases, nicotine for addiction and heart rate. Seven points available; five or more in clear sentences gets Band A.", write=['Tar causes bronchitis, narrowing the bronchi and bronchioles. Tar causes emphysema: it damages the alveoli, reducing the surface area for gas exchange. Tar causes lung cancer through abnormal cell division.', '§Nicotine is addictive and it increases the heart rate.']),
    S('5(a)(i)', 9, 'Name the cells labelled A', 1, "Question five, transpiration. Name the cells labelled A.", "spongy mesophyll", ["spongy mesophyll [1]"],
      "A labels the loosely packed, rounded cells with air spaces between them, just above the lower epidermis: spongy mesophyll. Palisade cells are tall and tightly packed near the top."),
    S('5(a)(ii)', 9, 'Name the two parts of the leaf that water diffuses', 2, "Name the two parts of the leaf the water diffuses through after evaporating.", "air spaces · stomata", ["air spaces [1]", "stomata [1]"],
      "Water evaporates from the mesophyll cells into the air spaces, then the vapour diffuses out through the stomata. That's exactly the specification's definition of transpiration."),
    S('5(b)(i)', 10, 'Describe the trend shown by the graph', 1, "Describe the trend: light intensity against rate of transpiration.", "As light intensity increases, the rate of transpiration increases.", ["as light intensity increases, rate increases [1]"],
      "Name both variables in the sentence. The reason is that light opens the stomata, so more water vapour escapes."),
    S('5(b)(ii)', 11, 'On the axes below, draw a line', 1, "Draw a line to show how increasing temperature affects the rate of transpiration.", "a line going up", ["line showing rate increasing with temperature [1]"],
      "Higher temperature gives water molecules more energy, so they evaporate and diffuse faster. More heat, more transpiration: a rising line.", write=[], w=[('line', 0.405, 0.333, 0.575, 0.215)]),
    S('5(b)(iii)', 11, 'Name one other environmental factor', 1, "Name one other environmental factor that affects transpiration.", "wind speed", ["wind (speed) / humidity [1]"],
      "Light and temperature are already used, so they can't count. Wind blows water vapour away from the leaf, keeping a steep diffusion gradient. Humidity also counts."),
    S('5(c)', 12, 'Describe and explain what will happen to the air bubble', 3, "Potometer. Describe and explain what happens to the air bubble as transpiration occurs.", "The bubble moves towards the plant. Water is lost from the leaves by evaporation and diffusion through the stomata, and the shoot takes up water to replace it.", ["bubble moves towards plant [1]", "water moves out of leaf / stomata ✓", "by evaporation / diffusion ✓", "water lost is replaced ✓ (any two [2])"],
      "The description is one mark: the bubble moves towards the shoot. The explanation is two: water evaporates and diffuses out of the leaves, so the shoot draws water up from the tube to replace it, pulling the bubble along. Nine out of nine.", write=['The bubble moves towards the plant.', '⤵Water evaporates from the leaves and diffuses out through the stomata, so the shoot takes up water from the tube to replace it.']),
    S('6(a)(i)', 13, 'Suggest why a woman with blocked oviducts', 1, "Question six, IVF. Why might a woman with blocked oviducts use IVF?", "sperm cannot reach the egg, so fertilisation cannot happen", ["sperm cannot reach egg / no fertilisation [1]"],
      "Fertilisation normally happens in the oviduct. If it's blocked, sperm and egg never meet. IVF does the fertilisation in a dish, so the blockage doesn't matter."),
    S('6(a)(ii)', 13, 'Suggest one other reason', 1, "Suggest one other reason a woman might use IVF.", "she does not release eggs (no ovulation)", ["lack of eggs / no ovulation / infertile [1]"],
      "If no eggs are released, natural fertilisation can't happen. With IVF, hormones make eggs mature and they're collected directly."),
    S('6(b)', 13, 'Hormones are given to a woman', 1, "Why are hormones given at the start of IVF?", "to make several eggs mature at once", ["to produce several eggs [1]"],
      "Fertility hormones make several ova mature in one cycle. More eggs means more chances of a successful embryo."),
    S('6(c)(i)', 15, 'Name the organs that produce male and female gametes', 2, "Name the organs that produce male and female gametes.", "testes · ovaries", ["testes; ovaries (in this order) [2]"],
      "Sperm are made in the testes, eggs in the ovaries. Male first, female second, matching the answer lines.", w=[('blanks',)]),
    S('6(c)(ii)', 15, 'Name the cell produced by fertilisation', 1, "Name the cell produced by fertilisation at stage one.", "zygote", ["zygote [1]"],
      "When the haploid sperm and egg nuclei fuse, the single diploid cell formed is a zygote."),
    S('6(c)(iii)', 15, 'Name the ball of identical cells', 1, "Name the ball of identical cells at stage three.", "embryo", ["embryo [1]"],
      "The zygote divides by mitosis into a ball of identical cells: the embryo."),
    S('6(c)(iv)', 15, 'Name the process X', 1, "Name process X, which happens in the uterus lining.", "implantation", ["implantation [1]"],
      "The embryo sinks into the thick uterus lining and attaches: implantation."),
    S('6(c)(v)', 15, 'Name the process that occurs at stage 5', 1, "Name the process at stage five, where the cells form different tissues and organs.", "differentiation", ["differentiation [1]"],
      "Identical cells becoming specialised into different tissues is differentiation. Nine out of nine."),
    S('7(a)(i)', 17, 'Use the diagram to describe two changes', 2, "Question seven. Describe two changes between stages A and B.", "the number of bacteria has doubled · antibiotic-resistant bacteria have appeared", ["more bacteria / doubled [1]", "resistant bacteria present [1]"],
      "Count the dots: three at A, six at B, so they've reproduced. And two of the new ones are black, antibiotic-resistant, which must have come from a mutation.", fig=(16, 0.0, 0.95), write=['the number of bacteria has doubled', '⤵antibiotic-resistant bacteria have appeared']),
    S('7(a)(ii)', 16, 'Stage C has not been completed', 3, "Draw what you'd expect at stage C, 24 hours after the antibiotic is added.", "four black dots, no white ones", ["black circles drawn [1]", "four black circles [1]", "no clear circles [1]"],
      "The antibiotic kills all the original bacteria, so no white circles. The two resistant ones survive and divide once in 24 hours, so four black circles. Check: stage D at 48 hours has eight, doubling again.", write=[], w=[('dots', 0.35, 0.588, 4)]),
    S('7(b)', 19, 'Complete the table using only the information', 4, "MRSA graph: true, false or cannot tell.", "True · False · Cannot tell · False", ["True [1]", "False [1]", "Cannot tell [1]", "False [1]"],
      "Both lines fall then level off: same trend, true. In 2007/8 admissions read about thirty-nine, not forty-five: false. 2003/4 isn't on the graph: cannot tell. The developed-in-hospital line is always below the admitted line: false.", fig=(18, 0.0, 0.76),
      w=[('tick', 'The trends for both groups', 'True', 0), ('tick', '45 patients (per 1000', 'False', 0), ('tick', 'More patients were admitted', 'Cannot', 0), ('tick', 'Each year, more patients developed', 'False', 0)]),
    S('7(c)(i)', 19, 'Suggest two measures that staff', 2, "Suggest two measures to reduce the spread of MRSA.", "wash hands between patients · isolate infected patients", ["gloves / gowns / PPE", "wash hands / sanitiser ✓", "isolate patients ✓", "clean spills / disinfectants (any two [2])"],
      "MRSA spreads by contact, so stop the contact: wash hands between patients, isolate anyone infected, wear gloves and aprons. Two different measures.", write=['wash hands between patients', '⤵isolate infected patients']),
    S('7(c)(ii)', 19, 'Suggest one measure that staff in hospitals could have used to kill', 1, "Suggest one measure staff could use to KILL MRSA.", "use disinfectant on surfaces", ["hand sanitiser / antiseptics / disinfectants [1]"],
      "This one must kill bacteria, not just block them, so gloves wouldn't count. Disinfectants, antiseptics and hand sanitiser kill microbes. Twelve out of twelve."),
    S('8(a)', 21, 'Use the letters A and a to complete the diagram', 4, "Question eight, peacocks. Complete the genetic diagram.", "AA × aa → Aa, Aa → AA, Aa, Aa, aa", ["first two rows correct [1]", "first generation Aa, Aa [1]", "gametes A a A a [1]", "AA Aa Aa aa [1]"],
      "The white parent is aa. Every first-generation bird is brown, so the brown parent must be AA; if it had been Aa, some white chicks would appear. AA gives A gametes, so the first generation is Aa. Crossing two Aa birds gives AA, Aa, Aa, aa: three brown to one white, matching the labels.", write=[],
      w=[('xy', 0.476, 0.24, 'AA'), ('xy', 0.476, 0.34, 'A'), ('xy', 0.476, 0.44, 'Aa'), ('xy', 0.714, 0.44, 'Aa'), ('xy', 0.418, 0.54, 'A'), ('xy', 0.537, 0.54, 'a'), ('xy', 0.656, 0.54, 'A'), ('xy', 0.773, 0.54, 'a'), ('xy', 0.418, 0.64, 'AA'), ('xy', 0.537, 0.64, 'Aa'), ('xy', 0.656, 0.64, 'Aa'), ('xy', 0.773, 0.64, 'aa')]),
    S('8(b)', 22, 'Describe how he could carry out a test', 3, "Describe how the breeder could test-cross his brown peacock.", "Cross the brown peacock with a white peahen (aa). If any offspring are white, he is Aa (heterozygous). If all the offspring are brown, he is AA (homozygous dominant).", ["cross with a white peahen [1]", "any white offspring → Aa [1]", "all brown → AA [1]"],
      "A test cross always uses the homozygous recessive, here a white aa peahen, because she can only give little a. If the peacock carries a little a, about half the chicks will be white. If they're all brown, he's AA. Give both outcomes for full marks. Seven out of seven."),
    S('9(a)(i)', 24, 'Choose the numbers of', 3, "Question nine. Which nuclei could be produced by meiosis?", "2, 4, 5, 8", ["2, 4, 5 and 8 [3]", "four numbers with one wrong [2]", "these five: 2 4 5 6 8 [1]"],
      "The cell has two pairs: a long pair and a short curved pair. Meiosis halves the number, so each gamete gets ONE long and ONE short chromosome, either colour. Diagrams two, four, five and eight each have exactly one of each. The others have too many, or two of the same type."),
    S('9(a)(ii)', 25, 'Name the process in meiosis that results in variation', 1, "Name the process in meiosis that results in variation.", "independent assortment", ["independent assortment [1]"],
      "Each pair lines up independently, so which chromosome of each pair goes into each gamete is random. That reshuffling is independent assortment, and it's why diagrams two, four, five and eight are all possible."),
    S('9(b)', 25, 'Give two functions of mitosis', 2, "Give two functions of mitosis in the body.", "growth · repair of damaged tissue", ["growth ✓", "replace worn-out cells ✓", "repair ✓ (any two [2])"],
      "Mitosis makes identical diploid cells, which is exactly what's needed for growth, repairing tissue and replacing worn-out cells. Making gametes is meiosis, so it wouldn't score. Six out of six."),
    S('10(a)(i)', 26, 'Which part of the diagram, A, B or C, represents the base', 1, "Question ten. Which part, A, B or C, is a base?", "C", ["C [1]"],
      "The bases are the rungs in the middle of the ladder, pairing across between the two strands. The sides are the sugar-phosphate backbone."),
    S('10(a)(ii)', 26, 'Name the two substances that make up the backbone', 2, "Name the two substances in the DNA backbone.", "sugar (deoxyribose) · phosphate", ["sugar / deoxyribose [1]", "phosphate [1]"],
      "The backbone alternates sugar, deoxyribose, and phosphate, with a base attached to each sugar.", w=[('blanks',)]),
    S('10(b)(i)', 27, 'Calculate the percentage', 3, "T is thirty-five percent. Calculate the percentage of C. Show your working.", "A = T = 35, so A + T = 70. 100 − 70 = 30. C = G, so C = 30 ÷ 2 · 15", ["35 + 35 = 70 [1]", "100 − 70 = 30 [1]", "30 ÷ 2 = 15 [1]"],
      "Base pairing means A equals T, so A is also thirty-five: seventy percent between them. That leaves thirty percent for C and G, and C equals G, so halve it: fifteen. Each line of working is a mark."),
    S('10(b)(ii)', 27, 'How many amino acids are coded for', 1, "How many amino acids does this length of DNA code for?", "6", ["6 [1]"],
      "Only one strand is read. Count it: eighteen bases. Three bases code for one amino acid, so eighteen divided by three is six. Counting both strands would give twelve, the classic wrong answer."),
    S('10(c)(i)', 28, 'Use a thick black line to show each cut', 3, "Show each cut the restriction enzyme makes.", "three staggered cuts between T and G", ["each staggered cut [1] × 3"],
      "Search for TGCA left to right on the top strand, and right to left on the bottom. Each time, cut between T and G. The two strands are cut at different points, so each cut is staggered, leaving sticky ends.", write=[], w=[('cuts', [2, 8, 17], [4, 10, 19])]),
    S('10(c)(ii)', 28, 'Into how many sections', 1, "How many sections will the DNA be cut into?", "4", ["4 [1]"],
      "Three cuts divide a line into four pieces. Eleven out of eleven: eighty out of eighty."),
]

V2024 = [
    C('1(a)', 2, "Male reproductive system diagram: name structures A and B.", "Question one, male reproductive system. Name A and B.", "A penis · B urethra", ["A penis [1]", "B urethra [1]"],
      "The penis places sperm in the vagina. The urethra is the tube running through it, carrying semen or urine out of the body."),
    C('1(b)', 2, "Give the functions of structures C and D.", "Give the functions of C and D.", "C: the sperm tube carries sperm from the testes. D: the prostate gland adds fluid to the sperm to make semen.", ["carries sperm (from the testes) [1]", "adds fluid / semen to sperm / nourishes sperm [1]"],
      "Every structure on the specification has one function to learn. The sperm tube is a transport tube; the prostate adds the fluid that nourishes the sperm and lets them swim."),
    C('1(c)', 1, "Why is the fluid added to sperm important?", "Why does the added fluid matter?", "it allows the sperm to swim", ["allows sperm to swim [1]"],
      "Sperm need a liquid to swim in using their flagellum. Five out of five."),
    C('2(a)', 1, "Label one antibody on the diagram.", "Question two, immunity. Label an antibody.", "label one of the Y-shaped proteins", ["one antibody labelled [1]"],
      "Antibodies are drawn as Y shapes binding to the antigens on the microorganism's surface. Label the Y, not the microbe."),
    C('2(b)', 2, "Why does each antibody act on only one type of microorganism?", "Why is each antibody specific?", "its shape is complementary to the shape of the antigen", ["complementary to the shape [1]", "of the antigen [1]"],
      "Like a key in a lock: each antibody's shape fits only one antigen shape. The words complementary and antigen are each a mark."),
    C('2(c)', 1, "How do antibodies help defend the body?", "How do antibodies help?", "they stop the microorganisms spreading", ["stops spread / prevents reproduction of microorganism [1]"],
      "Antibodies clump microorganisms together, so they can't spread or reproduce, and phagocytes can destroy them."),
    C('2(d)', 3, "Name the other white blood cell and how it destroys microorganisms.", "Name the other white blood cell and how it works.", "phagocytes engulf the microorganisms and digest them", ["phagocyte [1]", "engulf / surround [1]", "digest [1]"],
      "Lymphocytes make antibodies; phagocytes eat microbes. Engulf, then digest: two separate marks, so name both steps. Seven out of seven."),
    C('3(a)(i)', 2, "Osmosis in potato (region X in pure water): match a description from List 1 to an explanation from List 2.", "Question three, osmosis in potato. Match the two lists.", "B and E", ["B (water moved into cells from pure water) [1]", "E (dilute → more concentrated) [1]"],
      "Pure water is the most dilute solution there is, and the potato cytoplasm is more concentrated. Osmosis moves water from dilute to more concentrated, so water moves INTO the cells: statement B, explained by E."),
    C('3(a)(ii)', 2, "Predict and explain what happens to the level of the concentrated sugar solution.", "What happens to the level of the sugar solution?", "The level goes up, because water moves from the potato into the concentrated sugar solution by osmosis.", ["level increased [1]", "water moved into the sugar solution from the potato [1]"],
      "Now the sugar solution is the more concentrated side, so water leaves the potato cells and enters the solution. More liquid, higher level."),
    C('3(b)(i)', 2, "Describe what happens to the vacuole and cytoplasm of the plant cell.", "The plant cell is in a concentrated solution. What happens to the vacuole and the cytoplasm?", "the vacuole shrinks · the cytoplasm shrinks", ["became smaller / shrank [1]", "became smaller / shrank [1]"],
      "Water leaves the cell by osmosis, so the vacuole loses its sap and gets smaller, and the cytoplasm shrinks with it."),
    C('3(b)(ii)', 1, "What happens to the cell membrane?", "What happens to the cell membrane?", "it pulls away from the cell wall", ["pulls away from the cell wall [1]"],
      "The rigid cellulose wall stays the same shape while the contents shrink, so the membrane comes away from it. That's a plasmolysed cell. Seven out of seven."),
    C('4(a)(i)', 1, "How are cancer cells produced?", "Question four, cancer. How are cancer cells produced?", "uncontrolled cell division", ["uncontrolled / abnormal cell division [1]"],
      "A mutation removes the normal control on mitosis, so the cell divides again and again."),
    C('4(a)(ii)', 1, "Name a cause of skin cancer.", "Name a cause of skin cancer.", "UV light", ["UV light / radiation [1]"],
      "Ultraviolet radiation from the Sun or sunbeds damages DNA in skin cells, causing mutations."),
    C('4(b)', 6, "Six-mark written answer: compare the tumour cells with the normal cells shown.", "Six-mark comparison of tumour and normal cells.", "Tumour cells are larger, with larger nuclei and thicker membranes, and they are arranged irregularly. The tumour is malignant: it is not encapsulated, so its cells spread into blood vessels and around the body. Normal cells do not spread.",
      ["larger nucleus ✓", "thicker membrane ✓", "larger cells ✓", "irregular arrangement ✓", "malignant ✓", "not encapsulated ✓", "spreads into blood vessels ✓", "5+ points with good written English → Band A [5–6]"],
      "Compare means say how both differ, so pair every point: the tumour cell has a larger nucleus than the normal cell, and so on. Then classify it: no capsule and spreading means malignant. Five or more clear points gets Band A."),
    C('5(a)', 3, "Which person (A, B or C) is most at risk from their drinking? Explain.", "Question five, alcohol. Which person is most at risk, and why?", "B. B drinks the most units, more than the weekly limit, and drinks them all in one day: binge drinking.", ["B [1]", "most units / over the weekly limit ✓", "binge: all in one day ✓ (any two [2])"],
      "Two risks: total amount and how it's drunk. B drinks the most, above the recommended limit, and all at once. Binge drinking is what damages the liver most."),
    C('5(b)', 4, "True, false or can’t tell, from the graph of deaths and alcohol.", "True, false or can't tell.", "True · False · True · Can’t tell", ["True [1]", "False [1]", "True [1]", "Can’t tell [1]"],
      "Read only the graph. The last statement is about young women, but the data was for middle-aged women, so you can't tell. Never use outside knowledge in these tables. Seven out of seven."),
    C('6(a)', 1, "IVF: where are the eggs taken from?", "Question six, IVF. Where are the eggs taken from?", "the ovaries", ["ovaries [1]"],
      "Eggs mature in the ovaries and are collected from there."),
    C('6(b)', 1, "Where does the fertilisation take place in IVF?", "Where does fertilisation take place?", "in a Petri dish", ["Petri dish [1]"],
      "In vitro means in glass: fertilisation happens in a dish in the lab, not in the oviduct."),
    C('6(c)', 2, "How many cells after four divisions? Why might an egg not develop?", "How many cells after four divisions, and why might an egg not develop?", "16 cells. The egg and sperm may not have fused, so no fertilisation.", ["16 [1]", "no fertilisation / zygote may die [1]"],
      "Each division doubles the number: one, two, four, eight, sixteen. An unfertilised egg can't divide."),
    C('6(d–e)', 2, "Where is the embryo placed? What happens to its cells next?", "Where is the embryo placed, and what happens next?", "the lining of the uterus · its cells become specialised to form different tissues", ["lining of uterus [1]", "cells become specialised / different tissues [1]"],
      "The embryo implants in the thick uterus lining. Then its cells differentiate into different tissues. Say lining, not just uterus."),
    C('6(f)', 2, "Give one cause of infertility in a man and one in a woman.", "One cause of infertility in a man and one in a woman.", "man: lack of sperm · woman: blocked oviducts", ["male: lack of sperm / impotence [1]", "female: blocked oviducts / lack of ova [1]"],
      "Male infertility is mostly about sperm: too few or unable to swim. Female infertility: blocked oviducts or no eggs released. Eight out of eight."),
    C('7(a)', 5, "Heart attack: fill the gaps.", "Question seven, heart attacks. Fill the gaps.", "blockage · coronary · respire · glucose · oxygen", ["blockage [1]", "coronary [1]", "respire [1]", "glucose [1]", "oxygen [1]"],
      "A blockage in a coronary artery stops blood reaching heart muscle. Without glucose and oxygen the cells can't respire, so they die. Every gap is a key word."),
    C('7(b)(i)', 3, "72.4% of 5762 patients met their target. How many patients?", "72.4 percent of 5762 patients met their target. How many patients is that?", "72.4 ÷ 100 × 5762 = 4171.688 ≈ 4172", ["72.4/100 [1]", "× 5762 = 4171.688 [1]", "4172 [1]"],
      "Percent of means divide by a hundred and multiply. Then round: you can't have part of a patient, so four thousand one hundred and seventy-two."),
    C('7(b)(ii–iii)', 2, "Evaluate the treatment data: one point for it, one against.", "One point for the treatment, one against.", "for: more people met their target · against: only about 3% more", ["more people on target [1]", "only ~3 % difference [1]"],
      "Evaluating means both sides. It did help, but by only about three percent, which is small. The same point twice only scores once."),
    C('7(b)(iv)', 1, "Why might someone on target still have a heart attack?", "Why could someone on target still have a heart attack?", "they may have other risk factors, e.g. smoking", ["other risk factor named [1]"],
      "Blood pressure is only one risk factor. Smoking, obesity, stress or high cholesterol can still narrow the coronary arteries."),
    C('7(c)', 2, "Name the mesh tube and the procedure.", "Name the mesh tube and the procedure.", "stent · angioplasty", ["stent [1]", "angioplasty [1]"],
      "Angioplasty inflates a balloon inside the artery to widen it; the stent is the mesh tube left behind to hold it open. Thirteen out of thirteen."),
    C('8(a)', 1, "What type of drug is used against bacterial infections?", "Question eight. What type of drug treats bacterial infections?", "antibiotic", ["antibiotic [1]"],
      "Antibiotics kill bacteria or stop them growing. They don't work on viruses."),
    C('8(b)', 2, "Read the chart: highest and lowest regions.", "Read the chart: highest and lowest.", "Northern Ireland · Wales", ["Northern Ireland [1]", "Wales [1]"],
      "Tallest bar and shortest bar. Read carefully which way each part asks."),
    C('8(c–d)', 3, "Why monitor infections? Why do hospitals need extra hygiene?", "Why monitor infections, and why does hygiene matter so much in hospitals?", "Monitoring helps control the spread and prevent an outbreak. Hygiene reduces transmission. Hospital patients are vulnerable: already ill, with weaker immune systems.", ["prevent outbreak / control spread [1]", "reduces transmission [1]", "patients vulnerable / immune system compromised [1]"],
      "Data lets hospitals spot a rise early and act. Patients are already ill, so an infection is more dangerous for them. Six out of six."),
    C('9(a)', 4, "Garter snakes and toxic newts: explain how resistance became common.", "Question nine, natural selection. How did resistance become common in the snakes?", "Some snakes had a mutation giving resistance. Snakes without it died after eating newts. Resistant snakes survived, reproduced and passed on the gene for resistance.", ["mutation ✓", "non-resistant died ✓", "resistant survived ✓", "reproduced ✓", "passed on gene ✓ (any four [4])"],
      "Natural selection always starts with variation, here a random mutation. The toxin is the selection pressure: only resistant snakes survive to breed, so the resistance gene becomes more common each generation."),
    C('9(b)', 1, "Suggest an effect on the newt population.", "Suggest an effect on the newt population.", "some newts survive, so they won't become extinct", ["some newts survive / not extinct [1]"],
      "Not every snake eats every newt, so some newts survive and breed. Five out of five."),
    C('10(a)', 3, "Genetic engineering: genome, enzyme, ends.", "Question ten. Define genome, then name the enzyme and the ends it leaves.", "the entire genetic material of an organism · restriction enzyme · sticky ends", ["entire genetic makeup [1]", "restriction [1]", "sticky ends [1]"],
      "Genome means ALL the genetic material, not one gene. Restriction enzymes cut the DNA, leaving short single-stranded sticky ends that join to matching ends."),
    C('10(b)', 2, "Why are the bacteria grown in large numbers, and why do they make the human product?", "Why grow the bacteria, and why do they make the human product?", "they reproduce rapidly · they have the human gene", ["reproduce / clone [1]", "they have the human gene [1]"],
      "Bacteria divide very quickly, making clones. Each one contains the inserted human gene, so each makes the human protein."),
    C('10(c)', 2, "What type of molecule does the gene code for, and what is it made of?", "What does the gene code for, and what is that made of?", "a protein · amino acids", ["protein [1]", "amino acids [1]"],
      "Genes code for proteins, and proteins are chains of amino acids in the order set by the base triplets. Seven out of seven."),
    C('11(a)', 3, "Tay-Sachs pedigree: relationship, genotype, probability.", "Question eleven, the Tay-Sachs pedigree.", "father · TT · 50%", ["father [1]", "TT [1]", "50 % / 1:1 [1]"],
      "Use the key first, then reason from the affected children back to the parents' alleles."),
    C('11(b)', 4, "Identify the individual and draw the Punnett square for two carriers.", "Identify the individual, then draw the Punnett square.", "female with Tay-Sachs · Tt × Tt → TT, Tt, Tt, tt", ["female with Tay-Sachs [1]", "each correct parent [2]", "correct cross [1]"],
      "Two carriers are Tt. Each gives T or t, so the square gives TT, Tt, Tt, tt: a one in four chance of an affected child. Write gametes as single letters. Seven out of seven: eighty out of eighty."),
]

VIDEOS = [
    dict(id='2026', year=2026, title='Summer 2026 · Unit B2 Higher Tier', short='2026', date='Monday 8 June 2026', marks=80, scenes=V2026, pdf='Summer2026*Paper.pdf', paper=True),
    dict(id='2025', year=2025, title='Summer 2025 · Unit B2 Higher Tier', short='2025', date='Summer 2025', marks=80, scenes=V2025, pdf='Summer2025*Paper.pdf', paper=True),
    dict(id='2024', year=2024, title='Summer 2024 · Unit B2 Higher Tier', short='2024', date='Tuesday 11 June 2024', marks=80, scenes=V2024, pdf=None, paper=False),
]

# ---------- PDF geometry ----------
def page_words(pdf, pg):
    """[(x0, y0, x1, y1, text)] as full-page fractions, in reading order."""
    out = subprocess.run(['pdftotext', '-f', str(pg), '-l', str(pg), '-bbox', pdf, '-'], capture_output=True, text=True, check=True).stdout
    W, H = map(float, re.search(r'<page width="([\d.]+)" height="([\d.]+)"', out).groups())
    ws = []
    for a, b, c, d, t in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', out):
        x0, x1 = float(a) / W, float(c) / W
        if t != t.lstrip() and re.fullmatch(r'_{3,}[._]*', t.strip()):  # leading tabs widen the box: measure from the right
            x0 = x1 - len(t.strip()) * 0.0112
        ws.append((x0, float(b) / H, x1, float(d) / H, t.strip()))
    return ws

def page_lines(words):
    """Group words into text lines: [(y0, y1, [words])]."""
    lines = []
    for w in sorted(words, key=lambda w: (round(w[1] * 400), w[0])):
        if lines and abs(lines[-1][0] - w[1]) < 0.006: lines[-1][2].append(w); lines[-1][1] = max(lines[-1][1], w[3])
        else: lines.append([w[1], w[3], [w]])
    for l in lines: l[2].sort(key=lambda w: w[0])
    return lines

def rule_lines(png):
    """Horizontal ruled answer lines drawn as vector graphics: [(x0, x1, y)] as page fractions."""
    from PIL import Image
    im = Image.open(png).convert('L'); W, H = im.size; px = im.load(); rows = []
    for y in range(int(H * 0.06), int(H * 0.86)):
        best = run = start = bs = 0
        for x in range(int(W * 0.05), int(W * 0.95)):
            if px[x, y] < 140:
                if run == 0: start = x
                run += 1
                if run > best: best, bs = run, start
            else: run = 0
        if W * 0.25 < best < W * 0.84: rows.append((bs / W, (bs + best) / W, y / H))
    out = []
    for r in rows:
        if out and r[2] - out[-1][2] < 4 / H: continue
        out.append(r)
    return out

norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()

def find_line(lines, text, y_from=0.0):
    key = norm(text)
    for y0, y1, ws in lines:
        if y0 + 0.002 < y_from: continue
        t = norm(' '.join(w[4] for w in ws))
        if key[:40] in t or t.startswith(key[:25]): return (y0, y1, ws)
    return None

def phrase_spans(lines, phrase, y_from, y_to):
    """Every occurrence of a phrase (consecutive words on one line) between two heights: [(x0, x1, y0, y1)]."""
    toks = phrase.lower().split(); out = []
    for y0, y1, ws in lines:
        if not (y_from - 0.01 <= y0 <= y_to): continue
        txt = [w[4].lower().strip('()') for w in ws]
        for i in range(len(txt) - len(toks) + 1):
            if txt[i:i + len(toks)] == toks: out.append((ws[i][0], ws[i + len(toks) - 1][2], y0, y1))
    return sorted(out, key=lambda s: (s[2], s[0]))

def ink(v, s, words, lines, rules, region):
    """The handwriting for one scene: a list of primitives in page fractions (converted to crop fractions later)."""
    ya, yb = region
    items = s['write'] if s.get('write') is not None else [x.strip() for x in s['ans'].split(' · ')] if ' · ' in s['ans'] else [s['ans']]
    ops = s.get('w') or [('auto',)]
    out = []
    for op in ops:
        kind = op[0]
        if kind in ('auto', 'blanks'):
            blanks = [w for w in words if re.fullmatch(r'_{3,}[._]*', w[4]) and ya - 0.002 <= w[1] <= yb]
            blanks.sort(key=lambda w: (round(w[1] * 300), w[0]))
            if blanks:
                slots = [dict(x=b[0], y=b[3] - 0.004, w=max(0.06, b[2] - b[0])) for b in blanks]
                if kind == 'auto' and len(items) > len(slots):  # working out: write the extra lines in the space above the answer line
                    above = [l for l in lines if ya - 0.002 <= l[0] < blanks[0][1] - 0.012 and not any(re.fullmatch(r'_{3,}[._]*', w[4]) for w in l[2])]
                    y = (max(l[1] for l in above) if above else ya + 0.02) + 0.03
                    extra = len(items) - len(slots)
                    slots = [dict(x=0.16, y=y + 0.03 * k, w=0.7, work=1) for k in range(extra * 2)] + slots
            else:
                slots = [dict(x=r[0] + 0.005, y=r[2] - 0.004, w=r[1] - r[0] - 0.01) for r in rules if ya + 0.01 <= r[2] <= yb]
            if not slots:  # no answer space found: write under the question
                slots = [dict(x=0.14, y=ya + 0.045 + 0.028 * i, w=0.72) for i in range(4)]
            if kind == 'blanks': out.append(dict(t='fill', slots=slots, items=items))
            else: out.append(dict(t='flow', slots=slots, items=items))
        elif kind == 'tick':
            _, row, head, n = op
            rl = find_line(lines, row, ya)
            if not rl: sys.exit(f"tick row not found: {v} {s['q']}: {row}")
            heads = phrase_spans(lines, head, ya - 0.02, rl[0])
            if len(heads) <= n: sys.exit(f"tick header not found: {v} {s['q']}: {head} #{n}")
            hx = heads[n]; out.append(dict(t='tick', x=(hx[0] + hx[1]) / 2, y=(rl[0] + rl[1]) / 2))
        elif kind == 'xy':
            _, x, y, txt = op; out.append(dict(t='text', x=x, y=y + 0.008, txt=txt, c=1))
        elif kind == 'arrow':
            out.append(dict(t='arrow', x=op[1], y=op[2]))
        elif kind == 'line':
            out.append(dict(t='line', pts=[[op[1], op[2]], [op[3], op[4]]]))
        elif kind == 'dots':
            _, cx, cy, n = op; r = 0.016
            for k in range(n): out.append(dict(t='dot', x=cx + (-1.6 + k * 1.07) * r * 1.6 if n > 1 else cx, y=cy + (0.6 if k % 2 else -0.6) * r * 1.4, r=r))
        elif kind == 'grid':
            _, anchor, dy, rows = op
            al = find_line(lines, anchor, ya - 0.01)
            out.append(dict(t='grid', x=0.2, y=al[1] + dy, cw=0.11, ch=0.045, rows=rows))
        elif kind == 'cuts':
            _, top, bot = op
            letter_lines = [l for l in lines if len(l[2]) >= 15 and all(len(w[4]) == 1 for w in l[2])]
            T, B = letter_lines[-2][2], letter_lines[-1][2]
            for i, j in zip(top, bot):
                xt = (T[i][2] + T[i + 1][0]) / 2; xb = (B[j][2] + B[j + 1][0]) / 2
                yt0, yt1 = T[0][1] - 0.006, T[0][3] + 0.003; yb0, yb1 = B[0][1] - 0.003, B[0][3] + 0.006
                ym = (T[0][3] + B[0][1]) / 2
                out.append(dict(t='line', w=2.2, pts=[[xt, yt0], [xt, ym], [xb, ym], [xb, yb1]]))
    return out

def to_crop(prims):
    fx = lambda x: (x - CROP[0]) / (CROP[2] - CROP[0]); fy = lambda y: (y - CROP[1]) / (CROP[3] - CROP[1])
    r4 = lambda v: round(v, 4)
    for p in prims:
        if 'x' in p: p['x'] = r4(fx(p['x']))
        if 'y' in p: p['y'] = r4(fy(p['y']))
        if 'w' in p and p['t'] != 'line': p['w'] = r4(p['w'] / (CROP[2] - CROP[0]))
        if 'r' in p: p['r'] = r4(p['r'] / (CROP[2] - CROP[0]))
        if 'cw' in p: p['cw'] = r4(p['cw'] / (CROP[2] - CROP[0])); p['ch'] = r4(p['ch'] / (CROP[3] - CROP[1]))
        if 'pts' in p: p['pts'] = [[r4(fx(a)), r4(fy(b))] for a, b in p['pts']]
        if 'slots' in p: p['slots'] = [dict(x=r4(fx(sl['x'])), y=r4(fy(sl['y'])), w=r4(sl['w'] / (CROP[2] - CROP[0]))) for sl in p['slots']]
    return prims

def build(pdf_dir):
    from PIL import Image
    data_js = os.path.join(SITE, 'js', 'b2-videos-data.js'); vids = []
    for v in VIDEOS:
        scenes = [dict(s) for s in v['scenes']]
        pdf = None
        if v['pdf'] and pdf_dir:
            hits = glob.glob(os.path.join(pdf_dir, '*' + v['pdf'])); pdf = hits[0] if hits else None
        if v['paper'] and not pdf: sys.exit(f"question paper PDF for {v['id']} not found in {pdf_dir}")
        if pdf:
            pages = sorted({s['pg'] for s in scenes} | {s['fig'][0] for s in scenes if s.get('fig')})
            outdir = os.path.join(SITE, 'assets', 'pp', 'b2', v['id']); os.makedirs(outdir, exist_ok=True)
            W, L, R = {}, {}, {}
            with tempfile.TemporaryDirectory() as td:
                for pg in pages:
                    subprocess.run(['pdftoppm', '-r', '150', '-f', str(pg), '-l', str(pg), '-png', '-gray', '-singlefile', pdf, os.path.join(td, f'p{pg}')], check=True)
                    png = os.path.join(td, f'p{pg}.png'); im = Image.open(png).convert('L'); w, h = im.size
                    im.crop((int(CROP[0] * w), int(CROP[1] * h), int(CROP[2] * w), int(CROP[3] * h))).save(os.path.join(outdir, f'p{pg:02d}.webp'), 'WEBP', quality=60, method=6)
                    W[pg] = page_words(pdf, pg); L[pg] = page_lines(W[pg]); R[pg] = rule_lines(png)
            ys = []
            for s in scenes:
                hit = find_line(L[s['pg']], s['at'])
                if not hit: sys.exit(f"anchor not found: {v['id']} {s['q']} p{s['pg']}: {s['at']}")
                ys.append(hit[0])
            for i, s in enumerate(scenes):
                y0 = ys[i]; nxt = [ys[j] for j in range(len(scenes)) if j != i and scenes[j]['pg'] == s['pg'] and ys[j] > y0 + 0.004]
                y1 = min(nxt) if nxt else CROP[3]
                prims = ink(v['id'], s, W[s['pg']], L[s['pg']], R[s['pg']], (y0, y1 - 0.003))
                # the view: the question plus everything written, with context above (whole question stem if near)
                ink_ys = [p['y'] for p in prims if 'y' in p] + [sl['y'] for p in prims for sl in p.get('slots', [])[:12]] + [pt[1] for p in prims for pt in p.get('pts', [])]
                top = min([y0 - 0.06] + [y - 0.05 for y in ink_ys]); bot = max([y1] + [y + 0.03 for y in ink_ys])
                prev = [ys[j] for j in range(i) if scenes[j]['pg'] == s['pg']]
                if not prev and y0 - CROP[1] < 0.45: top = CROP[1]
                fy = lambda y: max(0.0, min(1.0, (y - CROP[1]) / (CROP[3] - CROP[1])))
                s['box'] = [round(fy(top), 4), round(fy(bot), 4)]
                s['ink'] = to_crop(prims)
                if s.get('fig'): s['look'] = dict(pg=s['fig'][0], box=[round(s['fig'][1], 4), round(s['fig'][2], 4)])
        from b2_teacher import TEACH
        for s in scenes:
            t = TEACH.get((v['id'], s['q']))
            if not t: sys.exit(f"no teacher script for {v['id']} {s['q']}")
            s['ask'], s['say'], s['why'] = t
            for k in ('at', 'fig', 'w', 'write'): s.pop(k, None)
        vids.append(dict(id=v['id'], year=v['year'], title=v['title'], short=v['short'], date=v['date'], marks=v['marks'], paper=v['paper'], scenes=scenes))
    total = {v['id']: sum(s['m'] for s in v['scenes']) for v in VIDEOS}
    for k, t in total.items():
        if t != 80: print(f'warning: {k} scenes add up to {t} marks, not 80')
    with open(data_js, 'w', encoding='utf8') as f:
        f.write('// Generated by tools/b2_videos.py from the CCEA GCSE Double Award Science Unit B2 (Higher Tier) papers and mark schemes.\n')
        f.write('// Do not edit by hand: change the scripts in tools/b2_videos.py and run it again.\n')
        f.write('const B2VIDS = ' + json.dumps(vids, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote', data_js, total)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--pdf-dir', default=None); a = ap.parse_args()
    build(a.pdf_dir)
