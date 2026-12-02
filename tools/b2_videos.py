#!/usr/bin/env python3
"""Build the GCSE Biology B2 past-paper video walkthroughs.

The "videos" play in the app: the question paper zooms to each question while a fast-paced voice (the device's
speech engine) works through it, the answer types in, and the mark scheme ticks off the marks.

This script holds the scripts (what is said and shown for every question part) and builds the assets:
  further-maths/assets/pp/b2/<year>/pNN.webp   the question-paper pages, cropped to the answer-box area
  further-maths/js/b2-videos-data.js           B2VIDS: every video, scene by scene, with the zoom box for each scene

Usage:  python3 tools/b2_videos.py --pdf-dir <folder with the CCEA PDFs>
The PDFs (CCEA GCSE Double Award Science, Unit B2 Higher Tier, question papers) are not stored in the repo; the
script finds them by year in the folder given. Without them it still rebuilds the data file using the boxes already
recorded in the existing data file.
"""
import argparse, glob, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'further-maths')
CROP = (0.06, 0.045, 0.945, 0.875)  # the bordered answer area of a CCEA page (x0, y0, x1, y1 as page fractions)

# A scene: (label, page, anchor text on that page, marks, spoken question, answer shown, mark-scheme points, spoken tip)
# The answer is spoken as well as shown. Points are what the CCEA mark scheme credits. Tip is spoken last.
def S(q, page, anchor, marks, ask, ans, ms, tip='', fig=None):
    # fig=(page, top, bottom): show this figure (a graph or diagram the question refers to) instead of the answer lines
    return dict(q=q, pg=page, at=anchor, m=marks, ask=ask, ans=ans, ms=ms, tip=tip, fig=fig)
def C(q, marks, card, ask, ans, ms, tip=''):  # a scene with no paper page (2024: mark scheme only)
    return dict(q=q, pg=0, card=card, m=marks, ask=ask, ans=ans, ms=ms, tip=tip)

V2026 = [
    S('1(a)(i)', 2, 'Name chamber A', 1, "Question one. Heart diagram. Chamber A receives blood from the body.", "Right atrium", ["right atrium [1]"], "Blood from the body comes in through the vena cava, into the right atrium. Say right, or you lose it."),
    S('1(a)(ii)', 2, 'Name blood vessels B and C', 3, "Name vessels B and C, and chamber D.", "B aorta · C pulmonary vein · D left ventricle", ["B aorta [1]", "C pulmonary vein [1]", "D left ventricle [1]"], "B is the big arch leaving the top: aorta. C comes in from the lungs: pulmonary vein. D has the thickest wall: left ventricle. Three marks."),
    S('1(b)(i)', 3, 'Complete the sentences by writing', 4, "Fill the gaps about blood vessels.", "Arteries carry blood under high pressure. Arteries and veins have muscle and elastic fibres. Capillaries have permeable walls.", ["arteries [1]", "arteries; veins (either order) [2]", "capillaries [1]"], "High pressure, arteries. Permeable walls, capillaries, because they exchange materials with tissues."),
    S('1(b)(ii)', 3, 'Give the function of valves', 1, "Function of valves.", "Prevent the backflow of blood", ["prevent backflow of blood [1]"], "Backflow is the magic word. That's question one, nine out of nine."),
    S('2(a)(i)', 5, 'Name the risk factor that affects', 1, "Question two. Bar chart of risk factors. Which affects the highest percentage?", "High cholesterol", ["high cholesterol [1]"], "Longest dark bar. High cholesterol, at about fifty percent.", fig=(4, 0.12, 0.9)),
    S('2(a)(ii)', 5, 'What percentage of the UK adult population has high', 1, "Percentage with high blood pressure.", "30 %", ["30 (%) [1]"], "Read the dark bar for high blood pressure: thirty.", fig=(4, 0.12, 0.9)),
    S('2(a)(iii)', 5, 'Give the percentage of the UK adult population that carry out', 2, "Percentage who DO carry out the exercise recommendations. Show working.", "34 % do NOT, so 100 − 34 = 66 %", ["34 read from graph [1]", "100 − 34 = 66 [1]"], "Trap! The bar shows people who do NOT exercise enough: thirty-four. Subtract from a hundred. Sixty-six. Write the working for both marks.", fig=(4, 0.12, 0.9)),
    S('2(a)(iv)', 5, 'Name one other risk factor', 1, "One other risk factor not on the chart.", "Stress", ["stress / hereditary / alcohol / age [1]"], "Not smoking, it's already on the chart. Stress is the safe one."),
    S('2(b)(i)', 6, 'Name the two substances required for respiration', 2, "Blocked coronary artery. Which two substances for respiration can't reach the heart muscle?", "Oxygen and glucose", ["oxygen [1]", "glucose [1]"], "Respiration needs glucose and oxygen. One mark each."),
    S('2(b)(ii)', 6, 'Explain what happens to heart muscle cells', 1, "What happens to heart muscle cells that can't respire?", "They die", ["die [1]"], "Short and sharp. They die. That's a heart attack."),
    S('2(c)', 6, 'Name one other medicine', 1, "Statins are given. Name another medicine for cardiovascular disease.", "Aspirin", ["aspirin [1]"], "Statins lower cholesterol, aspirin thins the blood. Nine out of nine."),
    S('3(a)(i)', 7, 'Explain how cancer cells are produced', 1, "Question three. How are cancer cells produced?", "Uncontrolled cell division", ["uncontrolled / abnormal cell division [1]"], "Uncontrolled is the key word."),
    S('3(a)(ii)', 7, 'Give two features of a malignant tumour', 2, "Two features of a malignant tumour.", "It spreads around the body. It is not encapsulated.", ["spread [1]", "not capsulated [1]"], "Malignant spreads, benign doesn't. Encapsulation is the second mark."),
    S('3(a)(iii)', 7, 'Name another type of tumour', 1, "Another type of tumour.", "Benign", ["benign [1]"], ""),
    S('3(a)(iv)', 7, 'Name the vaccine', 1, "The vaccine that helps prevent cervical cancer.", "HPV vaccine", ["HPV / human papillomavirus [1]"], ""),
    S('3(b)', 8, 'Complete the table below by writing a tick', 6, "Mitosis or meiosis, or both? Six statements, one tick each.", "Identical cells: mitosis. Four daughter cells: meiosis. Diploid cells: mitosis. Reduction division: meiosis. Produces ova: meiosis. Type of cell division: both.", ["identical cells → mitosis only [1]", "four daughter cells → meiosis only [1]", "diploid cells → mitosis only [1]", "reduction division → meiosis only [1]", "produces ova → meiosis only [1]", "type of cell division → both [1]"], "One tick per row. Two ticks on a row and that row scores zero. Eleven out of eleven."),
    S('4', 9, 'Describe and explain how sperm cells are adapted', 6, "Question four. The six-mark quality of written communication question. Sperm adaptations, then fertilisation.", "The sperm has a flagellum (tail) so it can swim to the egg. It has many mitochondria, which release energy for swimming. Its nucleus is haploid: 23 chromosomes, half the number in body cells. In fertilisation, the sperm nucleus fuses with the egg (ovum) nucleus in the oviduct. This forms a zygote, a diploid cell with 46 chromosomes.", ["flagellum ✓", "for swimming ✓", "haploid nucleus / 23 chromosomes ✓", "mitochondria for energy ✓", "nuclei fuse ✓", "in the oviduct ✓", "forms a zygote ✓", "diploid / 46 chromosomes ✓", "5+ points, good spelling and terms → Band A [5–6]"], "Eight indicative points, I've hit all eight. Band A needs at least five, in full sentences with the proper terms. Don't just list words."),
    S('5(a)', 10, 'Explain why superbugs, like MRSA', 1, "Question five. Why are superbugs like MRSA hard to get rid of?", "They are bacteria resistant to (many) antibiotics", ["bacterium that is resistant to some antibiotics [1]"], "Resistant to antibiotics. That's the mark."),
    S('5(b)', 11, 'Complete the table below using only information', 5, "True, false, or cannot tell, using only the chart.", "Belfast decreased 2020 to 2023: False. Northern same in 2020 and 2023: True. Southern higher than South Eastern in 2022: False. All lower in 2019: Cannot tell. Belfast total lower than Northern total: True.", ["False [1]", "True [1]", "False [1]", "Cannot tell [1]", "True [1]"], "Belfast actually went UP from 2020 to 2023: false. 2019 isn't on the chart at all, so cannot tell. Read only the chart, never your own knowledge.", fig=(10, 0.33, 0.9)),
    S('5(c)', 11, 'Some people do not use hand sanitiser', 3, "Visitors don't use hand sanitiser. Effect on MRSA in hospitals?", "MRSA infection levels would increase. Bacteria on visitors' hands are not killed, so they can be spread to patients, staff and surfaces.", ["increase in level of MRSA infection [1]", "bacteria on hands not killed [1]", "spread / transmitted to patients, staff, surfaces [1]"], "Three marks: say what happens, why, and how it spreads. Nine out of nine."),
    S('6(a)', 12, 'Name the type of enzyme', 1, "Question six, genetic engineering. Enzyme that cuts out the insulin gene.", "Restriction enzyme", ["restriction (enzymes) [1]"], ""),
    S('6(b)(i)', 13, 'Use the diagram opposite to describe', 3, "Describe steps one, two and three on the diagram.", "Step 1: the plasmid is removed from the bacterium. Step 2: the plasmid is cut open. Step 3: the human insulin gene is inserted into the plasmid.", ["remove plasmid from bacterium [1]", "cut plasmid open [1]", "insulin gene inserted into plasmid [1]"], "Remove, cut, insert. Easy three."),
    S('6(b)(ii)', 13, 'What bases must be present on the plasmid', 2, "Sticky ends show T and G. Which bases on the plasmid join to them?", "A joins with T · C joins with G", ["A [1]", "C [1] (in this order)"], "Base pairing: A with T, C with G. Order matters here."),
    S('6(c)', 14, 'Describe the processes that take place after Step 4', 2, "What happens after the plasmid goes back in, before downstreaming?", "The bacterium multiplies (and copies the plasmid), and the bacteria produce insulin.", ["bacterium multiplies [1]", "plasmid multiplies", "insulin produced [1]"], "Any two of three: bacteria multiply, plasmid multiplies, insulin made."),
    S('6(d)', 14, 'Give one advantage of producing human insulin', 1, "One advantage of genetically engineered insulin.", "Large amounts can be produced", ["large amounts / no animals / identical to human insulin / less immune response [1]"], "Lots of options. One clear one is enough. Nine out of nine."),
    S('7(a)(i)', 16, 'What is the relationship of individual 10', 1, "Question seven, the PKD pedigree. How is individual ten related to individual one?", "Granddaughter", ["granddaughter [1]"], "Ten is a circle, so female. Child of three, who is a child of one. Granddaughter."),
    S('7(a)(ii)', 16, 'Give the genotype of individual 4', 1, "Individual four has normal kidneys. Genotype?", "dd", ["dd [1]"], "PKD is dominant, so normal means two recessive alleles."),
    S('7(a)(iii)', 16, 'Give the term that describes the genotype', 1, "The term for that genotype.", "Homozygous recessive", ["homozygous recessive [1]"], "Both words. Homozygous on its own is not enough."),
    S('7(b)', 17, 'Give the two possible genotypes of individual 5', 2, "Two possible genotypes of individual five.", "DD and Dd", ["Dd [1]", "DD [1]"], "Five has PKD, both parents have it, so he could be either.", fig=(16, 0.32, 0.6)),
    S('7(c)', 17, 'Draw a Punnett square', 4, "Punnett square for individuals one and two.", "Gametes D and d × D and d → DD, Dd, Dd, dd", ["Punnett square drawn [1]", "parental gametes correct (each parent) [2]", "correct offspring [1]"], "One and two have an unaffected child, four, who is dd. So both parents must be Dd. That's the logic that wins all four marks.", fig=(16, 0.32, 0.6)),
    S('7(d)', 17, 'If individuals 6 and 7 have a child', 1, "Probability a child of six and seven has PKD?", "0 %", ["none / zero / 0 % [1]"], "Both are normal, dd and dd. No D allele to pass on. Zero. Ten out of ten.", fig=(16, 0.32, 0.6)),
    S('8(a)(i)', 18, 'Describe two trends', 2, "Question eight, house sparrows. Two trends in the graph.", "From region A to C (cold to warm) the percentage of small sparrows increases, and the percentage of large sparrows decreases.", ["small sparrows increase A → C [1]", "large sparrows decrease A → C [1]"], "One trend per line. Always say from where to where."),
    S('8(a)(ii)', 19, 'Region A has a very cold climate', 4, "Natural selection in the very cold region. Four marks.", "In the cold region, larger sparrows survived because they lose heat less rapidly. They reproduced and passed on their genes for large size, so most sparrows there are now large.", ["larger ones survived in the cold [1]", "because they lost less heat [1]", "reproduced [1]", "passed on genes (for large size) [1]"], "Survive, why, reproduce, pass on genes. That four-step script works for every natural selection question."),
    S('8(b)', 19, 'Complete the sentences below by writing', 3, "Fill the gaps about natural selection.", "…may result in the formation of a new species. …may become extinct.", ["evolution / formation [1]", "species [1]", "extinct [1]"], "Nine out of nine."),
    S('9(a)(i)', 20, 'Name molecule X', 1, "Question nine. Name molecule X on the DNA strand.", "Sugar (deoxyribose)", ["sugar (deoxyribose) [1]"], "The pentagons are the sugar. The ovals are phosphate."),
    S('9(a)(ii)', 20, 'Use the diagram to give one similarity', 2, "One similarity and one difference in the structure of the bases.", "Similarity: A and G are the same length. Difference: A and G are longer than C and T.", ["A and G same length / C and T same length [1]", "A/G longer than C/T [1]"], "Look at the box sizes on the diagram, not your memory."),
    S('9(b)(i)', 21, 'Name this hypothesis', 1, "Three bases code for one amino acid. Name the hypothesis.", "Base triplet hypothesis", ["base triplet (in this order) [1]"], "Base triplet, in that order."),
    S('9(b)(ii)', 21, 'Use the information in the table to name', 2, "Use the table to name the three amino acids in the boxes.", "ACG cysteine · TAC methionine · TAA isoleucine", ["all three correct [2]", "one or two correct [1]"], "Read the strand in threes from the top: A C G, T A C, T A A. Then look them up.", fig=(20, 0.06, 0.6)),
    S('9(b)(iii)', 22, 'Name the amino acid coded for by this mutation', 2, "The first A becomes T. Which amino acid now, and what's the effect?", "TCG codes for serine, so a different protein is made (or the protein is not formed).", ["serine [1]", "protein not formed / different protein made [1]"], "ACG becomes TCG: serine. One changed amino acid can change the whole protein. Eight out of eight. Full paper: eighty out of eighty.", fig=(20, 0.06, 0.6)),
]

V2025 = [
    S('1(a)(i)', 2, 'Name organs A and B', 2, "Question one, circulation diagram. Name organs A and B.", "A lungs · B kidney", ["A lungs [1]", "B kidney [1]"], "A is linked to the pulmonary vein: lungs. B has the renal vein: kidney."),
    S('1(a)(ii)', 2, 'Draw an arrow in the empty box', 1, "Arrow for blood flow in the pulmonary vein.", "Arrow pointing down, from the lungs towards the heart", ["arrow pointing down beside pulmonary vein [1]"], "Pulmonary vein goes lungs to heart. On this diagram that's downwards."),
    S('1(a)(iii)', 2, 'Name blood vessels C and D', 2, "Name vessels C and D.", "C hepatic portal vein · D vena cava", ["C hepatic portal vein [1]", "D vena cava [1]"], "C runs from the small intestine to the liver: hepatic portal vein. D carries blood back up to the heart: vena cava."),
    S('1(b)', 3, 'Which type of blood vessel', 2, "Which vessel is one cell thick, and which has valves?", "Capillaries · veins", ["capillaries [1]", "veins [1]"], "Seven out of seven."),
    S('2(a)(i)', 4, 'Between which days', 1, "Question two, uterus lining graph. When does menstruation happen?", "Between days 1 and 5", ["1 and 5 [1]"], "The lining is breaking down, the thickness drops, days one to five."),
    S('2(a)(ii)', 4, 'Give the day when ovulation', 1, "Day of ovulation.", "Day 14", ["14 [1]"], ""),
    S('2(a)(iii)', 4, 'Describe what happens to the uterus lining after day 28', 1, "After day 28, no fertilisation. The lining?", "It breaks down (sheds)", ["breaks down / decreases / sheds [1]"], ""),
    S('2(b)(i)', 5, 'Suggest one ethical reason', 1, "An ethical reason not to use contraception.", "Religious beliefs", ["appropriate religious / moral reason [1]"], ""),
    S('2(b)(ii)', 5, 'Name one STI caused by bacteria', 1, "An STI caused by bacteria.", "Chlamydia", ["chlamydia / gonorrhoea / syphilis [1]"], "Chlamydia is the one on the spec."),
    S('2(b)(iii)', 5, 'Name one STI caused by viruses', 1, "An STI caused by a virus.", "HIV", ["AIDS / HIV / HPV / herpes [1]"], "Six out of six."),
    S('3(a)', 6, 'Complete the sentences about some of the ways', 3, "Question three. Body defences, fill the gaps.", "The skin provides a barrier. Mucous membranes trap bacteria. Blood clotting stops blood loss.", ["(physical) barrier [1]", "trap / filter / catch [1]", "clotting [1]"], ""),
    S('3(b)(i)', 6, 'Name the chemicals produced by lymphocytes', 1, "Chemicals made by lymphocytes.", "Antibodies", ["antibody / antibodies [1]"], "Antibodies, not antibiotics. That slip costs marks every year."),
    S('3(b)(ii)', 7, 'Explain why', 3, "Infected again, secondary response, no symptoms. Explain why.", "Memory lymphocytes stay in the blood from the first infection. They make antibodies much faster and in larger numbers, so the bacteria are destroyed before symptoms appear. The person is immune.", ["memory cells / lymphocytes ✓", "remain in the blood a long time ✓", "more antibodies ✓", "antibodies made faster ✓", "immune ✓ (any three [3])"], "Any three. Memory cells, faster, more. Seven out of seven."),
    S('4', 8, 'Name the other two main chemicals', 6, "Question four, six-mark written answer. Besides carbon monoxide, name the two other main chemicals in smoke and their effects.", "Tar causes bronchitis: the bronchi and bronchioles narrow. Tar also causes emphysema, damaging the alveoli and reducing the surface area for gas exchange, and it causes lung cancer, abnormal cell division in the lungs. Nicotine is addictive and it increases the heart rate.", ["tar ✓", "bronchitis / narrowing of bronchi ✓", "emphysema / damaged alveoli ✓", "lung cancer ✓", "nicotine ✓", "addictive ✓", "affects heart rate ✓", "each effect linked to its chemical → Band A [5–6]"], "Every effect must sit with the right chemical. Mix them up and they don't count."),
    S('5(a)(i)', 9, 'Name the cells labelled A', 1, "Question five, transpiration. Name the cells labelled A.", "Spongy mesophyll", ["spongy mesophyll [1]"], ""),
    S('5(a)(ii)', 9, 'Name the two parts of the leaf that water diffuses', 2, "Two parts the water vapour diffuses through.", "Air spaces · stomata", ["air spaces [1]", "stomata [1]"], "Evaporate from mesophyll, diffuse through air spaces, out through stomata."),
    S('5(b)(i)', 10, 'Describe the trend shown by the graph', 1, "Describe the trend: light intensity against transpiration.", "As light intensity increases, the rate of transpiration increases", ["as light intensity increases, rate increases [1]"], "Name both variables in the sentence."),
    S('5(b)(ii)', 11, 'On the axes below, draw a line', 1, "Sketch the effect of temperature.", "A line rising from left to right", ["line showing rate increasing with temperature [1]"], "Hotter, faster evaporation, faster transpiration."),
    S('5(b)(iii)', 11, 'Name one other environmental factor', 1, "One other factor.", "Wind speed", ["wind (speed) / humidity [1]"], ""),
    S('5(c)', 12, 'Describe and explain what will happen to the air bubble', 3, "Potometer. What happens to the air bubble, and why?", "The bubble moves towards the plant. Water is lost from the leaves by evaporation and diffusion through the stomata, and the shoot takes up water to replace it.", ["bubble moves towards plant [1]", "water moves out of leaf / stomata ✓", "by evaporation / diffusion ✓", "water lost is replaced ✓ (any two [2])"], "Description, one mark. Explanation, two. Nine out of nine."),
    S('6(a)(i)', 13, 'Suggest why a woman with blocked oviducts', 1, "Question six, IVF. Why would blocked oviducts mean IVF?", "Sperm cannot reach the egg, so fertilisation can't happen", ["sperm cannot reach egg / no fertilisation [1]"], ""),
    S('6(a)(ii)', 13, 'Suggest one other reason', 1, "One other reason for IVF.", "She doesn't release eggs (no ovulation)", ["lack of eggs / no ovulation / infertile [1]"], ""),
    S('6(b)', 13, 'Hormones are given to a woman', 1, "Why give hormones at the start?", "To make several eggs mature at once", ["to produce several eggs [1]"], ""),
    S('6(c)(i)', 15, 'Name the organs that produce male and female gametes', 2, "Organs making male and female gametes.", "Testes · ovaries", ["testes; ovaries (in this order) [2]"], "Order matters: male first."),
    S('6(c)(ii)', 15, 'Name the cell produced by fertilisation', 1, "The cell made by fertilisation.", "Zygote", ["zygote [1]"], ""),
    S('6(c)(iii)', 15, 'Name the ball of identical cells', 1, "The ball of cells at stage three.", "Embryo", ["embryo [1]"], ""),
    S('6(c)(iv)', 15, 'Name the process X', 1, "Process X, in the uterus lining.", "Implantation", ["implantation [1]"], ""),
    S('6(c)(v)', 15, 'Name the process that occurs at stage 5', 1, "Stage five: cells become tissues and organs.", "Differentiation", ["differentiation [1]"], "Nine out of nine."),
    S('7(a)(i)', 17, 'Use the diagram to describe two changes', 2, "Question seven. Two changes between stages A and B.", "The number of bacteria has increased (doubled), and antibiotic-resistant bacteria have appeared.", ["more bacteria / doubled [1]", "resistant bacteria present [1]"], "", fig=(16, 0.0, 0.95)),
    S('7(a)(ii)', 17, 'Complete stage C', 3, "Draw stage C, 24 hours after the antibiotic.", "Draw four black circles (resistant bacteria) and no white ones", ["black circles drawn [1]", "four black circles [1]", "no clear circles [1]"], "The antibiotic kills the originals. The two resistant ones double to four. Stage D then shows eight.", fig=(16, 0.0, 0.95)),
    S('7(b)', 19, 'Complete the table using only the information', 4, "MRSA graph. True, false or cannot tell.", "Same trend for both groups: True. 45 admitted in 2007/8: False. More admitted in 2003/4 than 2007/8: Cannot tell. More developed MRSA in hospital every year: False.", ["True [1]", "False [1]", "Cannot tell [1]", "False [1]"], "2007/8 shows about 39, not 45. 2003/4 isn't on the graph. And the hospital-acquired line is always lower.", fig=(18, 0.0, 0.76)),
    S('7(c)(i)', 19, 'Suggest two measures that staff', 2, "Two measures to reduce the spread of MRSA.", "Wash hands between patients · isolate infected patients", ["gloves / gowns / PPE", "wash hands / sanitiser ✓", "isolate patients ✓", "clean spills / disinfectants (any two [2])"], ""),
    S('7(c)(ii)', 19, 'Suggest one measure that staff in hospitals could have used to kill', 1, "One measure to kill MRSA.", "Use disinfectants (or antiseptics, hand sanitiser)", ["hand sanitiser / antiseptics / disinfectants [1]"], "Twelve out of twelve."),
    S('8(a)', 21, 'Use the letters A and a to complete the diagram', 4, "Question eight, peacocks. Complete the genetic diagram.", "Parents AA × aa. Gametes A and a. First generation Aa and Aa. Gametes A, a, A, a. Second generation AA, Aa, Aa, aa.", ["first two rows correct [1]", "first generation Aa, Aa [1]", "gametes A a A a [1]", "AA Aa Aa aa [1]"], "The brown parent must be AA, because every first-generation bird is brown."),
    S('8(b)', 22, 'Describe how he could carry out a test', 3, "Describe a test cross for the brown peacock.", "Cross the brown peacock with a white peahen (aa). If any offspring are white, he is Aa (heterozygous). If all the offspring are brown, he is AA (homozygous dominant).", ["cross with a white peahen [1]", "any white offspring → Aa [1]", "all brown → AA [1]"], "Always cross with the homozygous recessive, then give both outcomes. Seven out of seven."),
    S('9(a)(i)', 24, 'Choose the numbers of', 3, "Question nine. Which nuclei could meiosis produce?", "2, 4, 5 and 8", ["2, 4, 5 and 8 [3]", "four numbers with one wrong [2]", "these five: 2 4 5 6 8 [1]"], "Meiosis halves the number: one long and one short chromosome in each nucleus. Any combination of colours. That's two, four, five and eight."),
    S('9(a)(ii)', 25, 'Name the process in meiosis that results in variation', 1, "Process in meiosis that gives variation.", "Independent assortment", ["independent assortment [1]"], ""),
    S('9(b)', 25, 'Give two functions of mitosis', 2, "Two functions of mitosis.", "Growth · repair of damaged tissue", ["growth ✓", "replace worn-out cells ✓", "repair ✓ (any two [2])"], "Six out of six."),
    S('10(a)(i)', 26, 'Which part of the diagram, A, B or C, represents the base', 1, "Question ten. Which label is the base?", "C", ["C [1]"], "The bases are the rungs in the middle, linking the strands."),
    S('10(a)(ii)', 26, 'Name the two substances that make up the backbone', 2, "Two substances in the backbone.", "Sugar (deoxyribose) and phosphate", ["sugar / deoxyribose [1]", "phosphate [1]"], ""),
    S('10(b)(i)', 27, 'Calculate the percentage', 3, "T is 35 percent. Calculate C. Show working.", "A = T = 35 %, so A + T = 70 %. 100 − 70 = 30 %. C = G, so C = 30 ÷ 2 = 15 %", ["35 + 35 = 70 [1]", "100 − 70 = 30 [1]", "30 ÷ 2 = 15 [1]"], "Three steps, three marks. Write every one."),
    S('10(b)(ii)', 27, 'How many amino acids are coded for', 1, "How many amino acids does this length of DNA code for?", "6", ["6 [1]"], "Eighteen bases on one strand, divided by three. Six. Count one strand, not both."),
    S('10(c)(i)', 28, 'Use a thick black line to show each cut', 3, "Mark every cut the restriction enzyme makes.", "Cut between T and G at every TGCA (reading left to right on the top strand, or right to left on the bottom): three staggered cuts.", ["each staggered cut [1] × 3"], "Search both strands. The cut is staggered, between T and G on each strand. That leaves sticky ends."),
    S('10(c)(ii)', 28, 'Into how many sections', 1, "How many sections?", "4", ["4 [1]"], "Three cuts make four pieces. Eleven out of eleven, eighty out of eighty."),
]

V2024 = [
    C('1(a)', 2, "Male reproductive system diagram: name structures A and B.", "Question one, male reproductive system. Name A and B.", "A penis · B urethra", ["A penis [1]", "B urethra [1]"]),
    C('1(b)', 2, "Give the functions of structures C and D.", "Functions of C and D.", "C: the sperm tube carries sperm from the testes. D: the prostate gland adds fluid to the sperm to make semen.", ["carries sperm (from the testes) [1]", "adds fluid / semen to sperm / nourishes sperm [1]"], "Learn one function for every structure."),
    C('1(c)', 1, "Why is the fluid added to sperm important?", "Why does the fluid matter?", "It allows the sperm to swim", ["allows sperm to swim [1]"], "Five out of five."),
    C('2(a)', 1, "Label one antibody on the diagram.", "Question two, immunity. Label an antibody.", "Label one of the Y-shaped proteins", ["one antibody labelled [1]"], "Antibodies are the Y shapes, not the bacterium."),
    C('2(b)', 2, "Why does each antibody act on only one type of microorganism?", "Why is an antibody specific?", "Its shape is complementary to the shape of the antigen", ["complementary to the shape [1]", "of the antigen [1]"], "Complementary shape, antigen. Two key words, two marks."),
    C('2(c)', 1, "How do antibodies help defend the body?", "What do antibodies do?", "They stop the microorganisms spreading", ["stops spread / prevents reproduction of microorganism [1]"]),
    C('2(d)', 3, "Name the other white blood cell and how it destroys microorganisms.", "The other white blood cell.", "Phagocytes engulf the microorganisms and digest them", ["phagocyte [1]", "engulf / surround [1]", "digest [1]"], "Engulf and digest. Seven out of seven."),
    C('3(a)(i)', 2, "Osmosis in potato (region X in pure water): match a description from List 1 to an explanation from List 2.", "Question three, osmosis in potato. Match the lists.", "B with E: water moved into the cells in region X from the pure water, because osmosis is movement of water from a dilute solution to a more concentrated one.", ["B (water moved into cells from pure water) [1]", "E (dilute → more concentrated) [1]"], "Water always moves from dilute to concentrated."),
    C('3(a)(ii)', 2, "Predict and explain what happens to the level of the concentrated sugar solution.", "What happens to the sugar solution level?", "The level goes up, because water moves into the concentrated sugar solution from the potato by osmosis", ["level increased [1]", "water moved into the sugar solution from the potato [1]"]),
    C('3(b)(i)', 2, "Describe what happens to the vacuole and cytoplasm of the plant cell.", "Plant cell in strong solution. Vacuole and cytoplasm?", "The vacuole shrinks and the cytoplasm shrinks", ["became smaller / shrank [1]", "became smaller / shrank [1]"]),
    C('3(b)(ii)', 1, "What happens to the cell membrane?", "And the membrane?", "It pulls away from the cell wall", ["pulls away from the cell wall [1]"], "That's plasmolysis. Seven out of seven."),
    C('4(a)(i)', 1, "How are cancer cells produced?", "Question four, cancer.", "Uncontrolled cell division", ["uncontrolled / abnormal cell division [1]"]),
    C('4(a)(ii)', 1, "Name a cause of skin cancer.", "Cause of skin cancer.", "UV light", ["UV light / radiation [1]"]),
    C('4(b)', 6, "Six-mark written answer: compare the tumour cells with the normal cells shown.", "Six-mark comparison of tumour and normal cells.", "Tumour cells are larger, with larger nuclei and thicker membranes, and they are arranged irregularly. The tumour is malignant: it is not encapsulated, so its cells can spread into the blood vessels and around the body. Normal cells do not spread.", ["larger nucleus ✓", "thicker membrane ✓", "larger cells ✓", "irregular arrangement ✓", "malignant ✓", "not encapsulated ✓", "spreads into blood vessels ✓", "5+ points with good written English → Band A [5–6]"], "Compare in matching pairs: tumour cell this, normal cell that."),
    C('5(a)', 3, "Which person (A, B or C) is most at risk from their drinking? Explain.", "Question five, alcohol. Which person is most at risk?", "B. B drinks the most units, more than the recommended weekly limit, and drinks them all in one day: binge drinking.", ["B [1]", "most units / over the weekly limit ✓", "binge: all in one day ✓ (any two [2])"]),
    C('5(b)', 4, "True, false or can’t tell, from the graph of deaths and alcohol.", "True, false, can't tell.", "Men, lowest total deaths at one unit a day: True. Fewer men than women died from CVD: False. Women at one unit have less CVD risk than at none: True. Young women would show the same trend: Can't tell.", ["True [1]", "False [1]", "True [1]", "Can’t tell [1]"], "The graph was about middle-aged women. Young women aren't on it: can't tell. Seven out of seven."),
    C('6(a)', 1, "IVF: where are the eggs taken from?", "Question six, IVF. Eggs come from?", "The ovaries", ["ovaries [1]"]),
    C('6(b)', 1, "Where does the fertilisation take place in IVF?", "Where does fertilisation happen?", "In a Petri dish", ["Petri dish [1]"]),
    C('6(c)', 2, "How many cells after four divisions? Why might an egg not develop?", "Cells after four divisions, and why it may fail.", "16 cells (2⁴). The egg and sperm might not have fused, so there is no fertilisation.", ["16 [1]", "no fertilisation / zygote may die [1]"], "Each division doubles: two, four, eight, sixteen."),
    C('6(d–e)', 2, "Where is the embryo placed? What happens to its cells next?", "Where is the embryo placed, and what happens next?", "Into the lining of the uterus. Its cells become specialised to form different tissues.", ["lining of uterus [1]", "cells become specialised / different tissues [1]"], "Say lining, not just uterus."),
    C('6(f)', 2, "Give one cause of infertility in a man and one in a woman.", "One male and one female cause of infertility.", "Man: lack of sperm. Woman: blocked oviducts.", ["male: lack of sperm / impotence [1]", "female: blocked oviducts / lack of ova [1]"], "Eight out of eight."),
    C('7(a)', 5, "Heart attack: fill the gaps.", "Question seven, heart attacks. Fill the gaps.", "A blockage in a coronary artery means heart muscle cells cannot respire, because glucose and oxygen cannot reach them.", ["blockage [1]", "coronary [1]", "respire [1]", "glucose [1]", "oxygen [1]"]),
    C('7(b)(i)', 3, "72.4% of 5762 patients met their target. How many patients?", "Percentage calculation.", "72.4 ÷ 100 × 5762 = 4171.688, so 4172 patients", ["72.4/100 [1]", "× 5762 = 4171.688 [1]", "4172 [1]"], "Round to a whole number of people."),
    C('7(b)(ii–iii)', 2, "Evaluate the treatment data: one point for it, one against.", "For and against the treatment.", "For: more people reached their blood pressure target. Against: only about 3 % more, so there's not much difference.", ["more people on target [1]", "only ~3 % difference [1]"], "Two different points. The same point twice scores once."),
    C('7(b)(iv)', 1, "Why might someone on target still have a heart attack?", "Why could someone on target still have a heart attack?", "They may have other risk factors, such as smoking or obesity", ["other risk factor named [1]"]),
    C('7(c)', 2, "Name the mesh tube and the procedure.", "Mesh tube and procedure.", "Stent · angioplasty", ["stent [1]", "angioplasty [1]"], "Thirteen out of thirteen."),
    C('8(a)', 1, "What type of drug is used against bacterial infections?", "Question eight. Drug against bacteria.", "Antibiotic", ["antibiotic [1]"]),
    C('8(b)', 2, "Read the chart: highest and lowest regions.", "Read the chart.", "Highest: Northern Ireland. Lowest: Wales.", ["Northern Ireland [1]", "Wales [1]"]),
    C('8(c–d)', 3, "Why monitor infections? Why do hospitals need extra hygiene?", "Why monitor, and why hygiene matters in hospital.", "Monitoring lets them control the spread and prevent an outbreak. Hygiene reduces transmission, and hospital patients are vulnerable: already ill, with weaker immune systems.", ["prevent outbreak / control spread [1]", "reduces transmission [1]", "patients vulnerable / immune system compromised [1]"], "Six out of six."),
    C('9(a)', 4, "Garter snakes and toxic newts: explain how resistance became common.", "Question nine, natural selection.", "Some snakes had a mutation giving resistance. Snakes without it died after eating newts. Resistant snakes survived, reproduced and passed on the gene for resistance.", ["mutation ✓", "non-resistant died ✓", "resistant survived ✓", "reproduced ✓", "passed on gene ✓ (any four [4])"], "Mutation, survive, reproduce, pass on. Same script every time."),
    C('9(b)', 1, "Suggest an effect on the newt population.", "Effect on the newts.", "Some newts will survive (not all are eaten), so the population can recover", ["some newts survive / not extinct [1]"], "Five out of five."),
    C('10(a)', 3, "Genetic engineering: genome, enzyme, ends.", "Question ten. Genome, enzyme, ends.", "The genome is the entire genetic material of an organism. Restriction enzymes cut the gene out, leaving sticky ends.", ["entire genetic makeup [1]", "restriction [1]", "sticky ends [1]"]),
    C('10(b)', 2, "Why are the bacteria grown in large numbers, and why do they make the human product?", "Bacteria.", "They reproduce (clone) rapidly. They make the product because they have the human gene.", ["reproduce / clone [1]", "they have the human gene [1]"]),
    C('10(c)', 2, "What type of molecule does the gene code for, and what is it made of?", "What does the gene code for?", "A protein, made of amino acids", ["protein [1]", "amino acids [1]"], "Seven out of seven."),
    C('11(a)', 3, "Tay-Sachs pedigree: relationship, genotype, probability.", "Question eleven, Tay-Sachs pedigree.", "Father · TT · 50 %", ["father [1]", "TT [1]", "50 % / 1:1 [1]"], "Use the key, then reason from the affected children."),
    C('11(b)', 4, "Identify the individual and draw the Punnett square for two carriers.", "Identify the person, then the Punnett square.", "Female with Tay-Sachs. Tt × Tt gives TT, Tt, Tt, tt.", ["female with Tay-Sachs [1]", "each correct parent [2]", "correct cross [1]"], "Gametes as single letters. Seven out of seven. That's the full paper."),
]

VIDEOS = [
    dict(id='2026', year=2026, title='Summer 2026 · Unit B2 Higher Tier', short='2026', date='Monday 8 June 2026', marks=80, scenes=V2026, pdf='Summer2026*Paper.pdf', paper=True),
    dict(id='2025', year=2025, title='Summer 2025 · Unit B2 Higher Tier', short='2025', date='Summer 2025', marks=80, scenes=V2025, pdf='Summer2025*Paper.pdf', paper=True),
    dict(id='2024', year=2024, title='Summer 2024 · Unit B2 Higher Tier', short='2024', date='Tuesday 11 June 2024', marks=80, scenes=V2024, pdf=None, paper=False),
]

def anchors_for(pdf, pages):
    """Return {page: [(yMinFrac, text)]} using pdftotext -bbox-layout."""
    out = {}
    with tempfile.TemporaryDirectory() as td:
        for pg in pages:
            f = os.path.join(td, 'b.html')
            subprocess.run(['pdftotext', '-f', str(pg), '-l', str(pg), '-bbox-layout', pdf, f], check=True)
            html = open(f, encoding='utf8').read()
            H = float(re.search(r'<page width="[\d.]+" height="([\d.]+)"', html).group(1))
            lines = []
            for m in re.finditer(r'<line xMin="[\d.]+" yMin="([\d.]+)"[^>]*>(.*?)</line>', html, re.S):
                words = re.findall(r'>([^<]*)</word>', m.group(2))
                lines.append((float(m.group(1)) / H, ' '.join(words)))
            out[pg] = lines
    return out

def norm(s): return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()

def build(pdf_dir):
    data_js = os.path.join(SITE, 'js', 'b2-videos-data.js')
    old = {}
    if os.path.exists(data_js):
        try:
            old = {(v['id'], i): sc.get('box') for v in json.loads(open(data_js, encoding='utf8').read().split('=', 1)[1].rstrip().rstrip(';')) for i, sc in enumerate(v['scenes'])}
        except Exception:
            old = {}
    vids = []
    for v in VIDEOS:
        scenes = [dict(s) for s in v['scenes']]
        pdf = None
        if v['pdf'] and pdf_dir:
            hits = glob.glob(os.path.join(pdf_dir, '*' + v['pdf']))
            pdf = hits[0] if hits else None
        pages = sorted({s['pg'] for s in scenes if s['pg']} | {s['fig'][0] for s in scenes if s.get('fig')})
        if pdf:
            outdir = os.path.join(SITE, 'assets', 'pp', 'b2', v['id']); os.makedirs(outdir, exist_ok=True)
            from PIL import Image
            with tempfile.TemporaryDirectory() as td:
                for pg in pages:
                    subprocess.run(['pdftoppm', '-r', '130', '-f', str(pg), '-l', str(pg), '-png', '-singlefile', pdf, os.path.join(td, 'p')], check=True)
                    im = Image.open(os.path.join(td, 'p.png')).convert('L')
                    W, H = im.size
                    im = im.crop((int(CROP[0] * W), int(CROP[1] * H), int(CROP[2] * W), int(CROP[3] * H)))
                    im.save(os.path.join(outdir, f'p{pg:02d}.webp'), 'WEBP', quality=62, method=6)
            A = anchors_for(pdf, pages)
            # the zoom box of each scene: from its anchor line to the next scene's anchor on the same page
            ys = []
            for s in scenes:
                lines = A[s['pg']]; key = norm(s['at']); y = None
                for yy, t in lines:
                    if key[:40] in norm(t) or norm(t).startswith(key[:25]):
                        y = yy; break
                if y is None:
                    sys.exit(f"anchor not found: {v['id']} {s['q']} p{s['pg']}: {s['at']}")
                ys.append(y)
            for i, s in enumerate(scenes):
                y0 = ys[i]; nxt = [ys[j] for j in range(i + 1, len(scenes)) if scenes[j]['pg'] == s['pg'] and ys[j] > y0]
                y1 = nxt[0] if nxt else CROP[3]
                # questions that refer to a figure above them on the same page (graphs, diagrams): include it
                prev_same = [ys[j] for j in range(i) if scenes[j]['pg'] == s['pg']]
                top = y0 - 0.02
                if not prev_same and y0 - CROP[1] < 0.6: top = CROP[1]
                fy = lambda y: max(0.0, min(1.0, (y - CROP[1]) / (CROP[3] - CROP[1])))
                s['box'] = [round(fy(top), 4), round(fy(max(y1, y0 + 0.08) - 0.005), 4)]
        else:
            for i, s in enumerate(scenes):
                if s['pg']: s['box'] = old.get((v['id'], i)) or [0, 1]
        for s in scenes:
            if s.get('fig'): s['pg'], s['box'] = s['fig'][0], [s['fig'][1], s['fig'][2]]
            s.pop('fig', None); s.pop('at', None)
        vids.append(dict(id=v['id'], year=v['year'], title=v['title'], short=v['short'], date=v['date'], marks=v['marks'], paper=v['paper'], scenes=scenes))
    total = {v['id']: sum(s['m'] for s in v['scenes']) for v in VIDEOS}
    for k, t in total.items():
        if t != 80: print(f'warning: {k} scenes add up to {t} marks, not 80')
    with open(data_js, 'w', encoding='utf8') as f:
        f.write('// Generated by tools/b2_videos.py from the CCEA GCSE Double Award Science Unit B2 (Higher Tier) papers and mark schemes.\n')
        f.write('// Do not edit by hand: change the scripts in tools/b2_videos.py and run it again.\n')
        f.write('const B2VIDS = ' + json.dumps(vids, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote', data_js, {k: v for k, v in total.items()})

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--pdf-dir', default=None); a = ap.parse_args()
    build(a.pdf_dir)
