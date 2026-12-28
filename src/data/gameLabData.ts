export interface SabotageStep {
  id: string;
  label: string;
  content: string; // Supports KaTeX $...$
}

export interface SabotageCase {
  id: string;
  paper: 'RA' | 'DA';
  topicId: string;
  topicTitle: string;
  title: string;
  scenario: string;
  steps: SabotageStep[];
  sabotagedStepId: string;
  reasons: { id: string; text: string; isCorrect: boolean }[];
  correction: string;
  novaReaction: string;
}

export interface ToolCard {
  id: string;
  name: string;
  tag: string;
  formula: string;
}

export interface ToolDeckBattle {
  id: string;
  paper: 'RA' | 'DA';
  topicId: string;
  topicTitle: string;
  monsterName: string;
  monsterTraits: string[];
  problemPrompt: string;
  hand: ToolCard[];
  winningCombo: [string, string]; // 2 card IDs
  comboExplanation: string;
  novaReaction: string;
}

export interface IntuitionBetScenario {
  id: string;
  paper: 'RA' | 'DA';
  topicId: string;
  topicTitle: string;
  title: string;
  setup: string;
  question: string;
  options: { id: string; label: string; isCorrect: boolean }[];
  simVisual: 'oscillate_diverge' | 'damped_stable' | 'singularity' | 'overfit_gap' | 'variance_shrink' | 'ridge_shrink';
  explanation: string;
  novaReaction: string;
}

export interface EscapeStage {
  stage: number;
  lockName: string;
  prompt: string;
  usesPreviousAs?: string; // e.g., "Use Lock 1's output as k"
  expectedValue: number;
  tolerance: number;
  unit: string;
  hint: string;
  solution: string;
}

export interface EscapeRoom {
  id: string;
  paper: 'RA' | 'DA';
  title: string;
  story: string;
  stages: EscapeStage[];
  rewardBadge: string;
}

export const SABOTAGE_CASES: SabotageCase[] = [
  {
    id: 'sab-ra-1',
    paper: 'RA',
    topicId: 'ra-robotics-kinematics-transforms',
    topicTitle: 'Spatial Kinematics & Transforms',
    title: 'The Inverted Frame Trap',
    scenario: 'A roboticist wants to express a target point $^A P = [4, 2, 0]^T$ (known in World Frame $\\{A\\}$) inside the Gripper Frame $\\{B\\}$. Frame $\\{B\\}$ is rotated by $90^\\circ$ about $Z$ and translated by $^A P_{Borg} = [1, 2, 0]^T$. Spot the sabotaged step!',
    steps: [
      { id: 's1', label: 'Step 1', content: 'Construct the rotation matrix: $^A_B R = R_z(90^\\circ) = \\begin{bmatrix} 0 & -1 & 0 \\\\ 1 & 0 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}$.' },
      { id: 's2', label: 'Step 2', content: 'Compute the displacement vector from $\\{B\\}$ origin to $P$: $\\Delta P = {^A P} - {^A P_{Borg}} = [3, 0, 0]^T$.' },
      { id: 's3', label: 'Step 3', content: 'Project $\\Delta P$ into Frame $\\{B\\}$ using $^B P = (^A_B R) \\cdot \\Delta P$.' },
      { id: 's4', label: 'Step 4', content: 'Evaluate the product to get the coordinates in Gripper Frame $\\{B\\}$.' }
    ],
    sabotagedStepId: 's3',
    reasons: [
      { id: 'r1', text: 'To invert a frame transform, you must multiply by $(^A_B R)^T$ (transpose), not $^A_B R$!', isCorrect: true },
      { id: 'r2', text: 'The translation vector should be added, not subtracted.', isCorrect: false },
      { id: 'r3', text: 'Rotation by $90^\\circ$ about $Z$ has $\\sin(90^\\circ) = 0$.', isCorrect: false }
    ],
    correction: 'Since $^A_B R$ maps $\\{B\\} \\to \\{A\\}$, going backwards ($\\{A\\} \\to \\{B\\}$) requires $(^A_B R)^{-1} = (^A_B R)^T$. So $^B P = (^A_B R)^T (^A P - ^A P_{Borg}) = [0, -3, 0]^T$.',
    novaReaction: 'Boom! Caught it! That missing transpose is literally the #1 kinematics trap in GATE RA.'
  },
  {
    id: 'sab-ra-2',
    paper: 'RA',
    topicId: 'ra-control-systems',
    topicTitle: 'Control Systems & Stability',
    title: 'The Routh-Hurwitz Sign Sabotage',
    scenario: 'An engineer checks stability of $s^3 + 2s^2 + 4s + 12 = 0$ using the Routh array.',
    steps: [
      { id: 's1', label: 'Step 1', content: 'Row $s^3$: $[1, 4]$ and Row $s^2$: $[2, 12]$.' },
      { id: 's2', label: 'Step 2', content: 'Compute $b_1$ for Row $s^1$: $b_1 = \\frac{2(4) - 1(12)}{2} = -2$.' },
      { id: 's3', label: 'Step 3', content: 'Row $s^0$ gets $12$. First column is $[1, 2, -2, 12]$.' },
      { id: 's4', label: 'Step 4', content: 'Since there is only 1 negative number ($-2$) in the first column, the system has exactly 1 RHP pole.' }
    ],
    sabotagedStepId: 's4',
    reasons: [
      { id: 'r1', text: 'It is the number of SIGN CHANGES ($+2 \\to -2$ and $-2 \\to +12$ = 2 poles), not the count of negative numbers!', isCorrect: true },
      { id: 'r2', text: 'Row $s^2$ should be divided by 2 before computing $b_1$.', isCorrect: false },
      { id: 'r3', text: 'All coefficients are positive, so it must be stable automatically.', isCorrect: false }
    ],
    correction: 'First column $[+1, +2, -2, +12]$ has **2 sign changes** ($+2 \\to -2$ and $-2 \\to +12$), meaning **2 poles in the Right-Half Plane**!',
    novaReaction: 'Yes!! Counting negative numbers instead of *sign changes* fools so many people under exam pressure.'
  },
  {
    id: 'sab-da-1',
    paper: 'DA',
    topicId: 'da-ml-supervised',
    topicTitle: 'Machine Learning & Validation',
    title: 'The Silent Data Leakage Bug',
    scenario: 'A data scientist builds a Ridge Classifier on a noisy medical dataset and reports 98% test accuracy. Spot the sabotage in their pipeline!',
    steps: [
      { id: 's1', label: 'Step 1', content: 'Impute missing values using the global column mean of the entire dataset $X$.' },
      { id: 's2', label: 'Step 2', content: 'Scale all features to zero mean and unit variance using `StandardScaler().fit_transform(X)`.' },
      { id: 's3', label: 'Step 3', content: 'Split into 80% Train and 20% Test using `train_test_split(X, y, test_size=0.2)`.' },
      { id: 's4', label: 'Step 4', content: 'Fit `RidgeClassifier(alpha=1.0)` on `X_train` and evaluate on `X_test`.' }
    ],
    sabotagedStepId: 's2',
    reasons: [
      { id: 'r1', text: 'Fitting the scaler (and imputer!) BEFORE `train_test_split` leaks test-set mean & variance into training!', isCorrect: true },
      { id: 'r2', text: 'RidgeClassifier does not work on standardized features.', isCorrect: false },
      { id: 'r3', text: '80/20 split is invalid; you must use 50/50.', isCorrect: false }
    ],
    correction: 'Always split FIRST, then `fit_transform` on `X_train` and only `transform` on `X_test` (using a `Pipeline`). Otherwise test statistics leak into your model!',
    novaReaction: 'Clean catch! Data leakage makes your CV score look godlike while your real-world model tanks.'
  },
  {
    id: 'sab-da-2',
    paper: 'DA',
    topicId: 'da-math-prob',
    topicTitle: 'Probability & Statistics',
    title: 'The Linear Variance Illusion',
    scenario: 'Given random variable $X$ with $\\mathbb{E}[X] = 5$ and $\\text{Var}(X) = 4$, a student computes properties of $Y = 3X - 2$.',
    steps: [
      { id: 's1', label: 'Step 1', content: 'Compute expectation: $\\mathbb{E}[Y] = 3\\mathbb{E}[X] - 2 = 3(5) - 2 = 13$.' },
      { id: 's2', label: 'Step 2', content: 'Use shift-invariance of variance: $\\text{Var}(3X - 2) = \\text{Var}(3X)$.' },
      { id: 's3', label: 'Step 3', content: 'Scale variance linearly: $\\text{Var}(3X) = 3 \\cdot \\text{Var}(X) = 3 \\cdot 4 = 12$.' },
      { id: 's4', label: 'Step 4', content: 'Compute standard deviation: $\\sigma_Y = \\sqrt{\\text{Var}(Y)}$.' }
    ],
    sabotagedStepId: 's3',
    reasons: [
      { id: 'r1', text: 'Variance scales with the SQUARE of the constant: $\\text{Var}(aX) = a^2 \\text{Var}(X) = 9 \\times 4 = 36$!', isCorrect: true },
      { id: 'r2', text: 'Subtracting 2 also reduces the variance by 2.', isCorrect: false },
      { id: 'r3', text: 'Expectation should be $3(5) = 15$ without subtracting 2.', isCorrect: false }
    ],
    correction: 'Variance has squared units, so $\\text{Var}(aX + b) = a^2 \\text{Var}(X)$. Here $\\text{Var}(3X - 2) = 3^2 \\times 4 = 36$, and $\\sigma_Y = 6$.',
    novaReaction: 'Nailed it! $a^2$ instead of $a$—classic 1-mark GATE trap neutralized.'
  }
];

export const TOOL_DECK_BATTLES: ToolDeckBattle[] = [
  {
    id: 'deck-ra-1',
    paper: 'RA',
    topicId: 'ra-robotics-kinematics-transforms',
    topicTitle: 'Robot Velocity & Singularities',
    monsterName: 'Singularity Sentinel',
    monsterTraits: ['Non-linear 2R Arm', 'Joint Velocity $\\dot{q} \\to \\infty$', 'Loses End-Effector DOF'],
    problemPrompt: 'You need to find the exact joint configurations $(\\theta_1, \\theta_2)$ where a 2-link planar manipulator loses mobility and cannot move in a Cartesian direction.',
    hand: [
      { id: 'c_jac', name: 'Manipulator Jacobian $J(q)$', tag: 'Differential Kinematics', formula: '$\\dot{x} = J(q)\\dot{q}$' },
      { id: 'c_det', name: 'Singular Determinant $\\det(J)=0$', tag: 'Rank Deficiency', formula: '$\\det(J) = 0$' },
      { id: 'c_euler', name: 'Euler-Lagrange Eq.', tag: 'Dynamics', formula: '$\\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}} - \\frac{\\partial L}{\\partial q} = \\tau$' },
      { id: 'c_routh', name: 'Routh Array', tag: 'Stability', formula: 'Sign changes in Col 1' },
      { id: 'c_bayes', name: 'Bayes Rule', tag: 'Probability', formula: '$P(A|B) \\propto P(B|A)P(A)$' }
    ],
    winningCombo: ['c_jac', 'c_det'],
    comboExplanation: 'First build the **Manipulator Jacobian $J(q)$** linking joint speeds to end-effector velocity, then solve **$\\det(J) = 0$** (for square $J$) to find where $J$ loses rank—like $\\theta_2 = 0^\\circ$ or $180^\\circ$!',
    novaReaction: 'Boom! $J(q)$ + $\\det(J)=0$ shattered its armor! Elbow-straight singularities have no chance against you.'
  },
  {
    id: 'deck-ra-2',
    paper: 'RA',
    topicId: 'ra-math-la',
    topicTitle: 'Linear Algebra & Matrix Powers',
    monsterName: 'The $A^{100}$ Leviathan',
    monsterTraits: ['Square $3\\times 3$ Matrix', 'High Matrix Power $A^{100}$', 'Eigenvalues Distinct'],
    problemPrompt: 'A GATE question asks you to compute $A^{100} v$ in under 90 seconds without multiplying matrices 99 times.',
    hand: [
      { id: 'c_diag', name: 'Eigen-Decomposition', tag: 'Spectral', formula: '$A = P D P^{-1}$' },
      { id: 'c_pow', name: 'Diagonal Power Trick', tag: 'Fast Compute', formula: '$A^k = P D^k P^{-1}$' },
      { id: 'c_gram', name: 'Gram-Schmidt', tag: 'Orthogonalization', formula: '$u_k = v_k - \\text{proj}$' },
      { id: 'c_bode', name: 'Bode Phase Margin', tag: 'Frequency', formula: '$180^\\circ + \\angle G(j\\omega_{gc})$' },
      { id: 'c_simpson', name: 'Simpson 1/3 Rule', tag: 'Integration', formula: '$\\frac{h}{3}[y_0 + 4y_1 + y_2]$' }
    ],
    winningCombo: ['c_diag', 'c_pow'],
    comboExplanation: 'Decompose $A = P D P^{-1}$ via **Eigen-Decomposition**, then raise only the diagonal entries $\\lambda_i^{100}$ via **Diagonal Power Trick**!',
    novaReaction: 'Zero brute force, pure elegance! Raising diagonal eigenvalues instead of multiplying matrices saves 10 minutes.'
  },
  {
    id: 'deck-da-1',
    paper: 'DA',
    topicId: 'da-ml-supervised',
    topicTitle: 'Regularization & Multicollinearity',
    monsterName: 'Overfit Hydra',
    monsterTraits: ['Collinear Features', 'Huge Weights $\\|w\\|_2$', 'High Test Variance'],
    problemPrompt: 'Your linear regression model has 50 correlated features, exploding coefficients, and terrible test RMSE. Pick the 2-card combo to tame it!',
    hand: [
      { id: 'c_scale', name: 'Standardize Features', tag: 'Preprocessing', formula: '$z = (x - \\mu)/\\sigma$' },
      { id: 'c_ridge', name: 'L2 Ridge Penalty', tag: 'Regularization', formula: '$\\min \\|y - Xw\\|^2 + \\lambda\\|w\\|_2^2$' },
      { id: 'c_bfs', name: 'Breadth-First Search', tag: 'AI Search', formula: 'FIFO Queue' },
      { id: 'c_gini', name: 'Gini Impurity', tag: 'Decision Trees', formula: '$1 - \\sum p_i^2$' },
      { id: 'c_euler2', name: 'Euler Method', tag: 'ODEs', formula: '$y_{n+1} = y_n + h f$' }
    ],
    winningCombo: ['c_scale', 'c_ridge'],
    comboExplanation: 'Always **Standardize Features** first (otherwise penalty $\\lambda\\|w\\|_2^2$ unfairly punishes smaller-unit features), then apply **L2 Ridge Penalty** to shrink correlated weights smoothly!',
    novaReaction: 'Textbook clean! People always forget to standardize *before* Ridge/Lasso—you didn’t!'
  },
  {
    id: 'deck-da-2',
    paper: 'DA',
    topicId: 'da-ai-search',
    topicTitle: 'Informed Search & Optimality',
    monsterName: 'Weighted Maze Golem',
    monsterTraits: ['Non-Unit Edge Costs', 'Goal Heuristic Available', 'Must Guarantee Shortest Path'],
    problemPrompt: 'You need to find the guaranteed minimum-cost path across a weighted road network using a heuristic $h(n) \\le h^*(n)$.',
    hand: [
      { id: 'c_astar', name: 'A* Evaluation $f=g+h$', tag: 'Informed Search', formula: '$f(n) = g(n) + h(n)$' },
      { id: 'c_admiss', name: 'Admissibility Check', tag: 'Optimality Guard', formula: '$0 \\le h(n) \\le h^*(n)$' },
      { id: 'c_dfs', name: 'Depth-First Search', tag: 'Uninformed', formula: 'LIFO Stack' },
      { id: 'c_kmeans', name: 'K-Means Inertia', tag: 'Clustering', formula: '$\\sum \\|x - \\mu_k\\|^2$' },
      { id: 'c_svd', name: 'Truncated SVD', tag: 'Dim. Reduction', formula: '$U_k \\Sigma_k V_k^T$' }
    ],
    winningCombo: ['c_astar', 'c_admiss'],
    comboExplanation: '**A* ($f = g + h$)** balances actual path cost + estimated remaining cost, and **Admissibility ($h(n) \\le h^*(n)$)** is the exact condition that guarantees A* never misses the optimal path!',
    novaReaction: 'Optimal path secured! Never overestimate $h(n)$ and A* has your back.'
  }
];

export const INTUITION_BETS: IntuitionBetScenario[] = [
  {
    id: 'bet-ra-1',
    paper: 'RA',
    topicId: 'ra-control-systems',
    topicTitle: 'PID & Pole Placement',
    title: 'Cranking Proportional Gain $K_p$ Too High',
    setup: 'You have a 2nd-order robotic joint with natural damping $\\zeta = 0.5$. You suddenly crank proportional gain $K_p$ by $5\\times$ without increasing derivative damping $K_d$.',
    question: 'What happens to the step response?',
    options: [
      { id: 'o1', label: 'Faster rise time, but larger overshoot & ringing oscillations', isCorrect: true },
      { id: 'o2', label: 'Slower rise time with zero overshoot', isCorrect: false },
      { id: 'o3', label: 'Steady-state error becomes infinite', isCorrect: false }
    ],
    simVisual: 'oscillate_diverge',
    explanation: 'Increasing $K_p$ raises $\\omega_n \\propto \\sqrt{K_p}$, which speeds up rise time—but since $\\zeta = \\frac{c}{2\\sqrt{K_p}}$, damping ratio *drops*, causing higher overshoot and ringing!',
    novaReaction: 'Cashed in!! High $K_p$ without $K_d$ = fast but bouncy robot arm.'
  },
  {
    id: 'bet-ra-2',
    paper: 'RA',
    topicId: 'ra-robotics-kinematics-transforms',
    topicTitle: 'Workspace Boundaries',
    title: 'Equal Link Lengths $l_1 = l_2$ at Full Extension',
    setup: 'A planar 2R manipulator has $l_1 = 50\\text{ cm}, l_2 = 50\\text{ cm}$. You command the end-effector to move radially outward right at radius $r = 100\\text{ cm}$ ($\theta_2 = 0^\\circ$).',
    question: 'What happens to the required joint velocities $\\dot{q}$?',
    options: [
      { id: 'o1', label: 'Joint velocities blow up ($\\dot{q} \\to \\infty$) — Kinematic Singularity!', isCorrect: true },
      { id: 'o2', label: 'Joint velocities drop to zero smoothly', isCorrect: false },
      { id: 'o3', label: 'Link 1 stops moving and only Link 2 rotates', isCorrect: false }
    ],
    simVisual: 'singularity',
    explanation: 'At $\\theta_2 = 0^\\circ$, $\\det(J) = l_1 l_2 \\sin(\\theta_2) = 0$. The arm cannot produce radial velocity outward, so $J^{-1} \\dot{x}$ explodes toward infinity!',
    novaReaction: 'Spot on! Never command a radial move at full elbow extension—unless you want the motors screaming.'
  },
  {
    id: 'bet-da-1',
    paper: 'DA',
    topicId: 'da-ml-supervised',
    topicTitle: 'Gradient Descent Dynamics',
    title: 'Doubling Learning Rate $\\eta$ Past $2 / L$',
    setup: 'You are minimizing a steep quadratic bowl $f(w) = \\frac{1}{2} L w^2$ with Gradient Descent $w_{t+1} = w_t - \\eta L w_t$. You set $\\eta > \\frac{2}{L}$.',
    question: 'What does the loss curve do?',
    options: [
      { id: 'o1', label: 'Oscillates across the valley and diverges to $\\infty$', isCorrect: true },
      { id: 'o2', label: 'Converges to the exact minimum in 1 step', isCorrect: false },
      { id: 'o3', label: 'Gets stuck in a flat saddle point', isCorrect: false }
    ],
    simVisual: 'oscillate_diverge',
    explanation: 'Since $w_{t+1} = (1 - \\eta L) w_t$, when $\\eta > 2/L$ we get $|1 - \\eta L| > 1$, so the step overshoots the valley wider and wider every iteration!',
    novaReaction: 'Winner!! $|1 - \\eta L| < 1$ is the golden stability rule for gradient descent.'
  },
  {
    id: 'bet-da-2',
    paper: 'DA',
    topicId: 'da-math-prob',
    topicTitle: 'Central Limit & Sampling',
    title: 'Quadrupling Sample Size ($n \\to 4n$)',
    setup: 'You estimate a population mean $\\mu$ using sample mean $\\bar{X}_n$. You collect $4\\times$ more i.i.d. samples.',
    question: 'How does the Standard Error of the mean change?',
    options: [
      { id: 'o1', label: 'Cuts in half ($\\div 2$)', isCorrect: true },
      { id: 'o2', label: 'Cuts by a factor of $4$ ($\\div 4$)', isCorrect: false },
      { id: 'o3', label: 'Stays unchanged', isCorrect: false }
    ],
    simVisual: 'variance_shrink',
    explanation: 'Standard Error is $\\text{SE} = \\sigma / \\sqrt{n}$. So $4\\times$ the data only halves the error ($\\sqrt{4} = 2$). That’s why brute-force data collection has diminishing returns!',
    novaReaction: 'Clean intuition! Square-root scaling ($1/\\sqrt{n}$) is one of the most tested stats facts.'
  }
];

export const ESCAPE_ROOMS: EscapeRoom[] = [
  {
    id: 'esc-ra-vault',
    paper: 'RA',
    title: 'Vault 27: The Autonomous Actuator Lab',
    story: 'The lab blast doors sealed! Chain 3 calculations together—each lock’s output unlocks the next terminal.',
    rewardBadge: 'Master of Chained Kinematics & Control',
    stages: [
      {
        stage: 1,
        lockName: 'Lock 1 · Matrix Trace Key',
        prompt: 'A $2\\times 2$ system matrix has eigenvalues $\\lambda_1 = 3$ and $\\lambda_2 = 5$. What is $\\text{Trace}(A)$?',
        expectedValue: 8,
        tolerance: 0.05,
        unit: '',
        hint: 'Remember: the trace of any square matrix equals the sum of its eigenvalues!',
        solution: '$\\text{Tr}(A) = \\lambda_1 + \\lambda_2 = 3 + 5 = 8$.'
      },
      {
        stage: 2,
        lockName: 'Lock 2 · 2R Arm Reach',
        prompt: 'A planar 2R robot arm has $l_1 = \\text{Lock 1}$ (in cm) and $l_2 = 6\\text{ cm}$. At $\\theta_1 = 0^\\circ, \\theta_2 = 90^\\circ$, what is the radial distance $r = \\sqrt{x^2 + y^2}$ of the end-effector?',
        usesPreviousAs: 'Set l₁ = Lock 1 output (8 cm)',
        expectedValue: 10,
        tolerance: 0.1,
        unit: 'cm',
        hint: 'At $90^\\circ$ between links, they form a right triangle! Use Pythagoras: $\\sqrt{8^2 + 6^2}$.',
        solution: 'Since $\\theta_2 = 90^\\circ$, $x = 8, y = 6 \\implies r = \\sqrt{8^2 + 6^2} = 10\\text{ cm}$.'
      },
      {
        stage: 3,
        lockName: 'Lock 3 · Natural Frequency Override',
        prompt: 'A unity-feedback system has characteristic equation $s^2 + 4s + (10 \\times \\text{Lock 2}) = 0$? Wait—let’s use $s^2 + 4s + (\\text{Lock 2} \\times 10 - 0) = s^2 + 4s + 100 = 0$. What is the undamped natural frequency $\\omega_n$ (in rad/s)?',
        usesPreviousAs: 'Uses Lock 2 output (10) → ωₙ² = 100',
        expectedValue: 10,
        tolerance: 0.1,
        unit: 'rad/s',
        hint: 'Compare $s^2 + 2\\zeta\\omega_n s + \\omega_n^2 = 0$ with $s^2 + 4s + 100 = 0$.',
        solution: '$\\omega_n^2 = 100 \\implies \\omega_n = 10\\text{ rad/s}$. Door unlocked!'
      }
    ]
  },
  {
    id: 'esc-da-vault',
    paper: 'DA',
    title: 'Vault 42: The Neural Inference Core',
    story: 'The GPU cluster is locked down! Solve 3 chained probability & ML equations to restore access.',
    rewardBadge: 'Architect of Inference',
    stages: [
      {
        stage: 1,
        lockName: 'Lock 1 · Determinant Gate',
        prompt: 'A $2\\times 2$ covariance matrix is $\\Sigma = \\begin{bmatrix} 5 & 2 \\\\ 2 & 2 \\end{bmatrix}$. Compute $\\det(\\Sigma)$.',
        expectedValue: 6,
        tolerance: 0.05,
        unit: '',
        hint: 'For $\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}$, $\\det = ad - bc$.',
        solution: '$\\det(\\Sigma) = (5)(2) - (2)(2) = 10 - 4 = 6$.'
      },
      {
        stage: 2,
        lockName: 'Lock 2 · Expected Value Shift',
        prompt: 'Let $X$ be a random variable with $\\mathbb{E}[X] = \\text{Lock 1}$. Compute $\\mathbb{E}[2X + 3]$.',
        usesPreviousAs: 'Set E[X] = Lock 1 output (6)',
        expectedValue: 15,
        tolerance: 0.05,
        unit: '',
        hint: 'Expectation is linear: $\\mathbb{E}[aX + b] = a\\mathbb{E}[X] + b$.',
        solution: '$\\mathbb{E}[2X + 3] = 2(6) + 3 = 15$.'
      },
      {
        stage: 3,
        lockName: 'Lock 3 · Precision-Recall F1 Key',
        prompt: 'Your classifier has Precision $P = 0.6$ and Recall $R = \\text{Lock 2} / 50 = 0.30$. Compute the F1-score ($\\frac{2PR}{P+R}$).',
        usesPreviousAs: 'Uses Lock 2 output (15) → R = 15/50 = 0.30',
        expectedValue: 0.4,
        tolerance: 0.02,
        unit: '',
        hint: '$F_1 = \\frac{2 \\times 0.6 \\times 0.3}{0.6 + 0.3}$.',
        solution: '$F_1 = \\frac{0.36}{0.90} = 0.40$. Core unlocked!'
      }
    ]
  }
];
