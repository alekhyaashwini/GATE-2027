export interface StudyFlashcard {
  id: string;
  cue: string;      // Cornell left / Flashcard front
  answer: string;   // Cornell right / Flashcard back (supports KaTeX)
}

export interface RecallCheckQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  takeaway: string;
}

export interface StudyChunk {
  id: string;
  paper: 'RA' | 'DA';
  title: string;
  estMinutes: number;
  oneLineHook: string;
  flashcards: StudyFlashcard[];
  blurtChecklist: string[]; // Key points to check against your Blank Sheet blurt
  feynmanPrompt: string;
  recallQuestions: RecallCheckQuestion[];
}

export const STUDY_CHUNKS: StudyChunk[] = [
  {
    id: 'chunk-ra-rot',
    paper: 'RA',
    title: '3D Rotation Matrices & Free Inverse',
    estMinutes: 20,
    oneLineHook: 'Why rotating back in 3D space costs zero matrix inversion.',
    flashcards: [
      {
        id: 'f1',
        cue: 'What makes a $3\\times 3$ matrix $R$ a valid rotation matrix in $SO(3)$?',
        answer: 'Columns are **orthonormal** ($R^T R = I$) and $\\det(R) = +1$ (right-handed, no reflection).'
      },
      {
        id: 'f2',
        cue: 'How do you invert $^A_B R$ in $O(1)$ without Gaussian elimination?',
        answer: '$R^{-1} = R^T$. Just transpose it! So $^B_A R = (^A_B R)^T$.'
      },
      {
        id: 'f3',
        cue: 'How do you convert point $^A P$ into Frame $\\{B\\}$?',
        answer: 'Subtract origin first, then transpose-rotate: $^B P = (^A_B R)^T (^A P - ^A P_{Borg})$.'
      }
    ],
    blurtChecklist: [
      'Orthonormal columns: dot product of different columns = 0, length = 1',
      'Determinant = +1 (not -1)',
      'Inverse equals Transpose: R⁻¹ = Rᵀ',
      'Point transform inversion: Rᵀ(P - P_org), NOT R·P'
    ],
    feynmanPrompt: 'Pretend Nova has never seen a robot arm. Explain in 1–2 simple sentences why $R^{-1} = R^T$ works!',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'If $R \\in SO(3)$ has $\\det(R) = +1$, what is $R \\cdot R^T$?',
        options: ['$I$ (Identity matrix)', '$-I$', '$0$', '$2R$'],
        correctIndex: 0,
        takeaway: 'Orthonormal rows & columns mean $R R^T = R^T R = I$.'
      },
      {
        id: 'rq2',
        prompt: 'To express a world point $^A P$ in gripper frame $\\{B\\}$, which matrix multiplies $(^A P - ^A P_{Borg})$?',
        options: ['$^A_B R$', '$(^A_B R)^T$', '$-^A_B R$', '$\\det(^A_B R)$'],
        correctIndex: 1,
        takeaway: 'Going backwards from $\\{A\\} \\to \\{B\\}$ always uses the transpose $(^A_B R)^T$.'
      }
    ]
  },
  {
    id: 'chunk-ra-routh',
    paper: 'RA',
    title: 'Routh-Hurwitz Stability in 60 Seconds',
    estMinutes: 20,
    oneLineHook: 'Spot unstable control poles without factoring high-degree polynomials.',
    flashcards: [
      {
        id: 'f1',
        cue: 'Necessary (not sufficient!) condition for stability of a characteristic polynomial?',
        answer: 'All coefficients must be **present (non-zero)** and have the **same sign**.'
      },
      {
        id: 'f2',
        cue: 'How do you count Right-Half Plane (unstable) poles from Column 1 of the Routh table?',
        answer: 'Count the number of **sign changes** going down Column 1 (not the count of negative numbers!).'
      },
      {
        id: 'f3',
        cue: 'What does an all-zero row in the Routh table signal?',
        answer: 'Symmetric roots about the origin (often **imaginary-axis poles** $\\pm j\\omega$ $\\implies$ marginal stability/oscillation).'
      }
    ],
    blurtChecklist: [
      'No missing powers & all same sign is necessary, not sufficient',
      'Column 1 sign changes = exact count of RHP poles',
      'Zero in Column 1 only -> replace with ε > 0 and take limit',
      'Entire row of zeros -> take derivative of auxiliary polynomial A(s)'
    ],
    feynmanPrompt: 'Explain to Nova in plain words: why is "all positive coefficients" NOT enough to guarantee a robot joint is stable?',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'Column 1 of a Routh array is $[1, 3, -2, 5]$. How many poles lie in the Right-Half Plane?',
        options: ['1 pole', '2 poles', '3 poles', '0 poles'],
        correctIndex: 1,
        takeaway: 'Sign changes: $+3 \\to -2$ (1) and $-2 \\to +5$ (2) = 2 RHP poles.'
      },
      {
        id: 'rq2',
        prompt: 'For $s^3 + 2s^2 + 4s + K = 0$, what range of $K > 0$ keeps the system stable?',
        options: ['$K < 8$', '$K > 8$', '$K < 4$', '$K > 2$'],
        correctIndex: 0,
        takeaway: '$b_1 = (2\\cdot 4 - 1\\cdot K)/2 > 0 \\implies 8 - K > 0 \\implies K < 8$.'
      }
    ]
  },
  {
    id: 'chunk-da-eigen',
    paper: 'DA',
    title: 'Eigenvalues, Trace & Determinant Shortcuts',
    estMinutes: 20,
    oneLineHook: 'Solve 80% of GATE Linear Algebra MCQs without expanding $\\det(A - \\lambda I)$.',
    flashcards: [
      {
        id: 'f1',
        cue: 'What are the two fastest invariants linking eigenvalues $\\lambda_i$ to matrix $A$?',
        answer: '$\\sum \\lambda_i = \\text{Trace}(A)$ and $\\prod \\lambda_i = \\det(A)$.'
      },
      {
        id: 'f2',
        cue: 'What happens to eigenvalues if you shift $A \\to A + kI$ or take $A^m$?',
        answer: 'Eigenvalues of $A + kI$ are $\\lambda_i + k$; eigenvalues of $A^m$ are $\\lambda_i^m$ (same eigenvectors!).'
      },
      {
        id: 'f3',
        cue: 'What is special about eigenvalues & eigenvectors of a real symmetric matrix ($A = A^T$)?',
        answer: 'All eigenvalues are **real**, and eigenvectors of distinct eigenvalues are **orthogonal**.'
      }
    ],
    blurtChecklist: [
      'Sum of eigenvalues = Trace(A)',
      'Product of eigenvalues = det(A)',
      'det(A) = 0 means at least one eigenvalue is 0 (singular)',
      'Symmetric matrix -> real eigenvalues + orthogonal eigenvectors'
    ],
    feynmanPrompt: 'Tell Nova in plain English: geometrically, what IS an eigenvector when a matrix transforms space?',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'A $3\\times 3$ matrix has eigenvalues $2, -1, 4$. What is $\\text{Trace}(A)$ and $\\det(A)$?',
        options: ['Trace $= 5$, $\\det = -8$', 'Trace $= -8$, $\\det = 5$', 'Trace $= 7$, $\\det = 8$', 'Trace $= 5$, $\\det = 8$'],
        correctIndex: 0,
        takeaway: 'Sum $= 2 - 1 + 4 = 5$; Product $= 2 \\times (-1) \\times 4 = -8$.'
      },
      {
        id: 'rq2',
        prompt: 'If $A$ has eigenvalue $\\lambda = 3$, what is the corresponding eigenvalue of $A^2 + 2I$?',
        options: ['$5$', '$9$', '$11$', '$13$'],
        correctIndex: 2,
        takeaway: '$\\lambda(A^2 + 2I) = 3^2 + 2 = 11$.'
      }
    ]
  },
  {
    id: 'chunk-da-biasvar',
    paper: 'DA',
    title: 'Bias-Variance Tradeoff & Regularization',
    estMinutes: 20,
    oneLineHook: 'Know instantly whether your ML model is underfitting, overfitting, or leaking.',
    flashcards: [
      {
        id: 'f1',
        cue: 'Train Error = 1%, Test Error = 24%. Diagnosis & fix?',
        answer: '**High Variance (Overfitting)**. Fix with more data, $L_1/L_2$ regularization, dropout, or simpler model.'
      },
      {
        id: 'f2',
        cue: 'Difference between $L_1$ (Lasso) and $L_2$ (Ridge) regularization?',
        answer: '$L_1$ ($\\lambda\\|w\\|_1$) produces **sparse weights** (exact zeros, feature selection). $L_2$ ($\\lambda\\|w\\|_2^2$) shrinks weights smoothly.'
      },
      {
        id: 'f3',
        cue: 'Why must you standardize features BEFORE Ridge/Lasso?',
        answer: 'Large-scale features have tiny $w_j$ and escape penalty; small-scale features get unfairly crushed.'
      }
    ],
    blurtChecklist: [
      'High Bias = underfitting (both train & test error high)',
      'High Variance = overfitting (train low, test high)',
      'L1 Lasso -> diamond constraint -> sparse exact-zero weights',
      'L2 Ridge -> circle constraint -> shrinks correlated weights',
      'Split train/test BEFORE fitting StandardScaler (no data leakage!)'
    ],
    feynmanPrompt: 'Explain to Nova like a friend: why does adding $L_1$ (Lasso) make some weights drop to *exact zero* while $L_2$ usually doesn’t?',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'As regularization strength $\\lambda$ increases from $0 \\to \\infty$, what happens to Bias and Variance?',
        options: ['Bias increases, Variance decreases', 'Bias decreases, Variance increases', 'Both increase', 'Both decrease'],
        correctIndex: 0,
        takeaway: 'Stronger regularization simplifies the model $\\implies$ higher bias, lower variance.'
      },
      {
        id: 'rq2',
        prompt: 'Which preprocessing step causes data leakage if run before `train_test_split`?',
        options: ['`StandardScaler().fit_transform(X)`', 'Dropping a constant ID column', 'Converting `sex` M/F to 0/1', 'Shuffling rows'],
        correctIndex: 0,
        takeaway: 'Computing mean/variance on the full dataset leaks test distribution into training!'
      }
    ]
  },
  {
    id: 'chunk-ra-dh',
    paper: 'RA',
    title: 'D-H Parameters & 2R Forward Kinematics',
    estMinutes: 20,
    oneLineHook: 'Build any serial robot arm transformation matrix without guessing frame axes.',
    flashcards: [
      {
        id: 'f1',
        cue: 'What are the 4 standard Denavit-Hartenberg (D-H) parameters and their axes?',
        answer: '$\\theta_i$ (rot about $Z_{i-1}$), $d_i$ (trans along $Z_{i-1}$), $a_i$ (trans along $X_i$), $\\alpha_i$ (rot about $X_i$).'
      },
      {
        id: 'f2',
        cue: 'Which D-H parameter is the joint variable for a **Revolute (R)** vs **Prismatic (P)** joint?',
        answer: '**Revolute**: $\\theta_i$ varies. **Prismatic**: $d_i$ varies. ($a_i$ and $\\alpha_i$ are always fixed link geometry!)'
      },
      {
        id: 'f3',
        cue: 'End-effector $(x, y)$ of a planar 2R arm with lengths $l_1, l_2$ and angles $\\theta_1, \\theta_2$?',
        answer: '$x = l_1\\cos\\theta_1 + l_2\\cos(\\theta_1 + \\theta_2)$, $y = l_1\\sin\\theta_1 + l_2\\sin(\\theta_1 + \\theta_2)$.'
      }
    ],
    blurtChecklist: [
      'Z-axis always lies along the joint axis of motion',
      'X_i is perpendicular to both Z_{i-1} and Z_i',
      'a_i and α_i belong to X_i; d_i and θ_i belong to Z_{i-1}',
      'Planar 2R uses (θ₁ + θ₂) in the second link, NOT just θ₂'
    ],
    feynmanPrompt: 'Explain to Nova in 1–2 sentences: why does the second link of a 2R arm use $\\cos(\\theta_1 + \\theta_2)$ instead of $\\cos(\\theta_2)$?',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'In standard D-H convention, link length $a_i$ is measured along which axis?',
        options: ['$X_i$', '$Z_{i-1}$', '$Y_i$', '$Z_i$'],
        correctIndex: 0,
        takeaway: '$a_i$ is the common normal distance along $X_i$ between $Z_{i-1}$ and $Z_i$.'
      },
      {
        id: 'rq2',
        prompt: 'A 2R planar arm has $l_1 = 4, l_2 = 3$. At $\\theta_1 = 0^\\circ, \\theta_2 = 90^\\circ$, what is $(x, y)$?',
        options: ['$(4, 3)$', '$(7, 0)$', '$(3, 4)$', '$(0, 7)$'],
        correctIndex: 0,
        takeaway: '$x = 4\\cos 0^\\circ + 3\\cos 90^\\circ = 4$, $y = 4\\sin 0^\\circ + 3\\sin 90^\\circ = 3$.'
      }
    ]
  },
  {
    id: 'chunk-ra-jacobian',
    paper: 'RA',
    title: 'Manipulator Jacobian, Singularities & Statics',
    estMinutes: 20,
    oneLineHook: 'Connect joint speeds $\\dot{q}$ to end-effector velocity $\\dot{x}$ and static torques $\\tau$.',
    flashcards: [
      {
        id: 'f1',
        cue: 'What are the two dual equations of the Manipulator Jacobian $J(q)$?',
        answer: 'Velocity: $\\dot{x} = J(q)\\dot{q}$ and Static Torque: $\\tau = J(q)^T F$ (notice the transpose!).'
      },
      {
        id: 'f2',
        cue: 'How do you find kinematic singularities for a square $n \\times n$ Jacobian?',
        answer: 'Solve $\\det(J(q)) = 0$. At singularities, the robot loses $\\ge 1$ Cartesian DOF and $\\dot{q} \\to \\infty$.'
      },
      {
        id: 'f3',
        cue: 'What is $\\det(J)$ for a standard planar 2R manipulator?',
        answer: '$\\det(J) = l_1 l_2 \\sin(\\theta_2)$, so singularities occur at $\\theta_2 = 0^\\circ$ (stretched) and $180^\\circ$ (folded).'
      }
    ],
    blurtChecklist: [
      'Velocity: ẋ = J q̇',
      'Static joint torque: τ = Jᵀ F (virtual work principle)',
      'Singularity condition: det(J) = 0 (rank deficiency)',
      '2R arm singular at θ₂ = 0° or 180° (independent of θ₁)'
    ],
    feynmanPrompt: 'Explain to Nova why a robot arm gets stuck trying to push straight out when its elbow is completely straight ($\\theta_2 = 0^\\circ$).',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'If end-effector force is $F$, what is the required static joint torque vector $\\tau$?',
        options: ['$J^T F$', '$J F$', '$J^{-1} F$', '$(J^T)^{-1} F$'],
        correctIndex: 0,
        takeaway: 'By conservation of virtual work ($\\tau^T \\delta q = F^T \\delta x$), $\\tau = J^T F$.'
      },
      {
        id: 'rq2',
        prompt: 'For a 2R planar arm, at which $\\theta_2$ does $\\det(J) = l_1 l_2 \\sin(\\theta_2)$ vanish?',
        options: ['$0^\\circ$ and $180^\\circ$', '$90^\\circ$ only', '$45^\\circ$', 'Never vanishes'],
        correctIndex: 0,
        takeaway: '$\\sin(\\theta_2) = 0$ at $\\theta_2 = 0^\\circ$ (full reach) and $180^\\circ$ (folded back).'
      }
    ]
  },
  {
    id: 'chunk-ra-mechatronics',
    paper: 'RA',
    title: 'Mechatronics: Encoders, Op-Amps & ADC',
    estMinutes: 20,
    oneLineHook: 'Lock in easy 10+ marks from sensors, quadrature encoders, and ADC resolution.',
    flashcards: [
      {
        id: 'f1',
        cue: 'How does quadrature decoding (4x) boost an optical encoder with $N$ PPR?',
        answer: 'Counting rising & falling edges of both A and B channels gives $4N$ counts/rev $\\implies$ resolution $= \\frac{360^\\circ}{4N}$.'
      },
      {
        id: 'f2',
        cue: 'What is the step size (LSB) of an $n$-bit ADC with reference voltage $V_{ref}$?',
        answer: '$\\text{Resolution} = \\frac{V_{ref}}{2^n}$ (or $\\frac{V_{FS}}{2^n - 1}$); max quantization error $= \\pm \\frac{1}{2}\\text{LSB}$.'
      },
      {
        id: 'f3',
        cue: 'Ideal Op-Amp gain for Inverting vs Non-Inverting amplifier?',
        answer: 'Inverting: $A_v = -\\frac{R_f}{R_{in}}$. Non-Inverting: $A_v = 1 + \\frac{R_f}{R_1}$.'
      }
    ],
    blurtChecklist: [
      'Quadrature 4x mode: 4 × PPR counts per revolution',
      'Phase A leads B by 90° -> tells direction of rotation',
      'n-bit ADC has 2^n levels; step size = V_ref / 2^n',
      'Ideal Op-Amp: zero input current, virtual short V+ = V-'
    ],
    feynmanPrompt: 'Explain to Nova why a quadrature encoder needs TWO channels (A and B) $90^\\circ$ out of phase instead of just one!',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'A 500 PPR optical encoder is used in $4\\times$ quadrature mode. What is its angular resolution?',
        options: ['$0.18^\\circ$', '$0.72^\\circ$', '$0.36^\\circ$', '$0.09^\\circ$'],
        correctIndex: 0,
        takeaway: '$4 \\times 500 = 2000$ counts/rev $\\implies 360^\\circ / 2000 = 0.18^\\circ$.'
      },
      {
        id: 'rq2',
        prompt: 'An 8-bit ADC has $V_{ref} = 5.12\\text{ V}$. What is its step size (1 LSB)?',
        options: ['$20\\text{ mV}$', '$10\\text{ mV}$', '$40\\text{ mV}$', '$5\\text{ mV}$'],
        correctIndex: 0,
        takeaway: '$5.12\\text{ V} / 2^8 = 5.12 / 256 = 0.02\\text{ V} = 20\\text{ mV}$.'
      }
    ]
  },
  {
    id: 'chunk-ra-dynamics',
    paper: 'RA',
    title: 'Euler-Lagrange Dynamics & PLC Logic',
    estMinutes: 20,
    oneLineHook: 'Master robot torque equations and industrial PLC ladder logic in one shot.',
    flashcards: [
      {
        id: 'f1',
        cue: 'Write the canonical manipulator dynamics equation.',
        answer: '$M(q)\\ddot{q} + C(q, \\dot{q})\\dot{q} + G(q) = \\tau$ (Inertia + Coriolis/Centrifugal + Gravity).'
      },
      {
        id: 'f2',
        cue: 'What is the Lagrangian $L$ and the Euler-Lagrange equation?',
        answer: '$L = K - P$ (Kinetic minus Potential!), and $\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = \\tau_i$.'
      },
      {
        id: 'f3',
        cue: 'In PLC Ladder Logic, how are AND vs OR vs Latching (Seal-in) wired?',
        answer: 'Series contacts = **AND**, Parallel branches = **OR**, Output coil contact in parallel with Start = **Seal-in Latch**.'
      }
    ],
    blurtChecklist: [
      'L = K - P (MINUS potential energy, not plus!)',
      'M(q) is symmetric and positive definite',
      'PLC scan cycle: Read Inputs -> Execute Program -> Update Outputs',
      'Series = AND, Parallel = OR, NC Stop button in series'
    ],
    feynmanPrompt: 'Tell Nova why the Lagrangian is $K - P$ (kinetic minus potential) instead of total energy $K + P$!',
    recallQuestions: [
      {
        id: 'rq1',
        prompt: 'In $M(q)\\ddot{q} + C(q,\\dot{q})\\dot{q} + G(q) = \\tau$, which term represents centrifugal and Coriolis forces?',
        options: ['$C(q,\\dot{q})\\dot{q}$', '$M(q)\\ddot{q}$', '$G(q)$', '$\\tau$'],
        correctIndex: 0,
        takeaway: '$M(q)\\ddot{q}$ is inertia, $C(q,\\dot{q})\\dot{q}$ is Coriolis/centrifugal, and $G(q)$ is gravity.'
      },
      {
        id: 'rq2',
        prompt: 'What is the correct order of a standard PLC scan cycle?',
        options: ['Input Scan → Program Execution → Output Update', 'Program Execution → Input Scan → Output Update', 'Output Update → Input Scan → Program Execution', 'Continuous interrupt only'],
        correctIndex: 0,
        takeaway: 'PLCs always snapshot inputs first, run ladder rungs top-to-bottom, then write physical outputs.'
      }
    ]
  }
];
