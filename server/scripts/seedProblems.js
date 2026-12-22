/*
 * Seeds the problem set. Run from the server directory: npm run seed
 *
 * Idempotent: a problem whose name already exists is skipped untouched, so this
 * can be re-run after adding new entries below without duplicating anything.
 */
const mongoose = require('mongoose');
const { MONGO_URI } = require('../config');
const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');

const problems = [
    {
        name: 'Sum of Two Numbers',
        difficulty: 'Easy',
        statement: `Given two integers A and B on a single line separated by a space, print their sum.

Input
A single line containing two space-separated integers A and B.

Output
A single integer: the value of A + B.

Constraints
-1000000000 <= A, B <= 1000000000`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    long long a, b;
    std::cin >> a >> b;
    std::cout << a + b;
    return 0;
}`,
            py: `a, b = map(int, input().split())
print(a + b)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long a = sc.nextLong();
        long b = sc.nextLong();
        System.out.println(a + b);
    }
}`,
        },
        samples: [['2 3', '5'], ['-7 10', '3']],
        hidden: [['0 0', '0'], ['1000000000 1000000000', '2000000000'], ['-1000000000 -1000000000', '-2000000000']],
    },

    {
        name: 'Maximum of Three Numbers',
        difficulty: 'Easy',
        statement: `Given three integers A, B and C on a single line, print the largest of them.

Input
A single line containing three space-separated integers A, B and C.

Output
A single integer: the largest of the three.

Constraints
-1000000000 <= A, B, C <= 1000000000`,
        solutionCode: {
            cpp: `#include <iostream>
#include <algorithm>

int main() {
    long long a, b, c;
    std::cin >> a >> b >> c;
    std::cout << std::max(a, std::max(b, c));
    return 0;
}`,
            py: `a, b, c = map(int, input().split())
print(max(a, b, c))`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long a = sc.nextLong();
        long b = sc.nextLong();
        long c = sc.nextLong();
        System.out.println(Math.max(a, Math.max(b, c)));
    }
}`,
        },
        samples: [['1 7 3', '7'], ['-5 -2 -9', '-2']],
        hidden: [['4 4 4', '4'], ['1000000000 0 -1000000000', '1000000000'], ['-1 -1 0', '0']],
    },

    {
        name: 'Even or Odd',
        difficulty: 'Easy',
        statement: `Given an integer N, print "Even" if it is even and "Odd" if it is odd.

Input
A single line containing one integer N.

Output
Exactly one word: Even or Odd.

Constraints
-1000000000 <= N <= 1000000000`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    long long n;
    std::cin >> n;
    std::cout << (n % 2 == 0 ? "Even" : "Odd");
    return 0;
}`,
            py: `n = int(input())
print("Even" if n % 2 == 0 else "Odd")`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long n = sc.nextLong();
        System.out.println(n % 2 == 0 ? "Even" : "Odd");
    }
}`,
        },
        samples: [['4', 'Even'], ['7', 'Odd']],
        hidden: [['0', 'Even'], ['-3', 'Odd'], ['-8', 'Even']],
    },

    {
        name: 'Factorial',
        difficulty: 'Easy',
        statement: `Given a non-negative integer N, print N! (the product of all integers from 1 to N). By definition 0! = 1.

Input
A single line containing one integer N.

Output
A single integer: the value of N!.

Constraints
0 <= N <= 20`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    int n;
    std::cin >> n;
    unsigned long long result = 1;
    for (int i = 2; i <= n; i++) {
        result *= i;
    }
    std::cout << result;
    return 0;
}`,
            py: `n = int(input())
result = 1
for i in range(2, n + 1):
    result *= i
print(result)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long result = 1;
        for (int i = 2; i <= n; i++) {
            result *= i;
        }
        System.out.println(result);
    }
}`,
        },
        samples: [['5', '120'], ['0', '1']],
        hidden: [['1', '1'], ['10', '3628800'], ['20', '2432902008176640000']],
    },

    {
        name: 'Reverse a String',
        difficulty: 'Easy',
        statement: `Given a single word S, print it reversed.

Input
A single line containing the word S. It contains no spaces.

Output
The characters of S in reverse order.

Constraints
1 <= length of S <= 1000
S consists of printable characters other than spaces.`,
        solutionCode: {
            cpp: `#include <iostream>
#include <string>
#include <algorithm>

int main() {
    std::string s;
    std::cin >> s;
    std::reverse(s.begin(), s.end());
    std::cout << s;
    return 0;
}`,
            py: `s = input().strip()
print(s[::-1])`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        System.out.println(new StringBuilder(s).reverse().toString());
    }
}`,
        },
        samples: [['hello', 'olleh'], ['abc', 'cba']],
        hidden: [['a', 'a'], ['racecar', 'racecar'], ['CodeSphere', 'erehpSedoC']],
    },

    {
        name: 'Count Vowels',
        difficulty: 'Easy',
        statement: `Given a single word S, count how many of its characters are vowels. The vowels are a, e, i, o and u, in either upper or lower case.

Input
A single line containing the word S. It contains no spaces.

Output
A single integer: the number of vowels in S.

Constraints
1 <= length of S <= 1000`,
        solutionCode: {
            cpp: `#include <iostream>
#include <string>

int main() {
    std::string s;
    std::cin >> s;
    const std::string vowels = "aeiouAEIOU";
    int count = 0;
    for (char c : s) {
        if (vowels.find(c) != std::string::npos) {
            count++;
        }
    }
    std::cout << count;
    return 0;
}`,
            py: `s = input().strip()
print(sum(1 for c in s if c in "aeiouAEIOU"))`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        int count = 0;
        for (char c : s.toCharArray()) {
            if ("aeiouAEIOU".indexOf(c) >= 0) {
                count++;
            }
        }
        System.out.println(count);
    }
}`,
        },
        samples: [['hello', '2'], ['xyz', '0']],
        hidden: [['AEIOU', '5'], ['CodeSphere', '4'], ['b', '0']],
    },

    {
        name: 'Nth Fibonacci Number',
        difficulty: 'Medium',
        statement: `The Fibonacci sequence is defined as F(0) = 0, F(1) = 1 and F(n) = F(n-1) + F(n-2) for n >= 2.

Given N, print F(N).

Input
A single line containing one integer N.

Output
A single integer: the value of F(N).

Constraints
0 <= N <= 90

Note that F(90) does not fit in a 32-bit integer.`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    int n;
    std::cin >> n;
    long long a = 0, b = 1;
    for (int i = 0; i < n; i++) {
        long long next = a + b;
        a = b;
        b = next;
    }
    std::cout << a;
    return 0;
}`,
            py: `n = int(input())
a, b = 0, 1
for _ in range(n):
    a, b = b, a + b
print(a)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            long next = a + b;
            a = b;
            b = next;
        }
        System.out.println(a);
    }
}`,
        },
        samples: [['7', '13'], ['0', '0']],
        hidden: [['1', '1'], ['10', '55'], ['90', '2880067194370816120']],
    },

    {
        name: 'Prime Check',
        difficulty: 'Medium',
        statement: `Given an integer N, print "Prime" if N is a prime number and "Not Prime" otherwise.

A prime number is an integer greater than 1 whose only positive divisors are 1 and itself.

Input
A single line containing one integer N.

Output
Exactly one of: Prime or Not Prime.

Constraints
1 <= N <= 1000000000`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    long long n;
    std::cin >> n;
    bool prime = n > 1;
    for (long long i = 2; i * i <= n && prime; i++) {
        if (n % i == 0) {
            prime = false;
        }
    }
    std::cout << (prime ? "Prime" : "Not Prime");
    return 0;
}`,
            py: `n = int(input())
prime = n > 1
i = 2
while i * i <= n and prime:
    if n % i == 0:
        prime = False
    i += 1
print("Prime" if prime else "Not Prime")`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long n = sc.nextLong();
        boolean prime = n > 1;
        for (long i = 2; i * i <= n && prime; i++) {
            if (n % i == 0) {
                prime = false;
            }
        }
        System.out.println(prime ? "Prime" : "Not Prime");
    }
}`,
        },
        samples: [['7', 'Prime'], ['10', 'Not Prime']],
        hidden: [['1', 'Not Prime'], ['2', 'Prime'], ['999999937', 'Prime']],
    },

    {
        name: 'Greatest Common Divisor',
        difficulty: 'Medium',
        statement: `Given two positive integers A and B, print their greatest common divisor: the largest integer that divides both of them.

Input
A single line containing two space-separated integers A and B.

Output
A single integer: gcd(A, B).

Constraints
1 <= A, B <= 1000000000`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    long long a, b;
    std::cin >> a >> b;
    while (b != 0) {
        long long t = a % b;
        a = b;
        b = t;
    }
    std::cout << a;
    return 0;
}`,
            py: `a, b = map(int, input().split())
while b:
    a, b = b, a % b
print(a)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long a = sc.nextLong();
        long b = sc.nextLong();
        while (b != 0) {
            long t = a % b;
            a = b;
            b = t;
        }
        System.out.println(a);
    }
}`,
        },
        samples: [['12 18', '6'], ['7 13', '1']],
        hidden: [['100 10', '10'], ['1000000000 1000000000', '1000000000'], ['270 192', '6']],
    },

    {
        name: 'Sum of Array Elements',
        difficulty: 'Medium',
        statement: `Given an array of N integers, print the sum of all its elements.

Input
The first line contains the integer N.
The second line contains N space-separated integers.

Output
A single integer: the sum of the array.

Constraints
1 <= N <= 100000
-1000000 <= each element <= 1000000`,
        solutionCode: {
            cpp: `#include <iostream>

int main() {
    int n;
    std::cin >> n;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        std::cin >> x;
        sum += x;
    }
    std::cout << sum;
    return 0;
}`,
            py: `import sys
data = sys.stdin.read().split()
n = int(data[0])
print(sum(int(x) for x in data[1:1 + n]))`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long sum = 0;
        for (int i = 0; i < n; i++) {
            sum += sc.nextLong();
        }
        System.out.println(sum);
    }
}`,
        },
        samples: [['5\n1 2 3 4 5', '15'], ['3\n-1 -2 -3', '-6']],
        hidden: [['1\n0', '0'], ['4\n1000000 1000000 1000000 1000000', '4000000'], ['6\n-5 5 -5 5 -5 5', '0']],
    },

    {
        name: 'Second Largest Element',
        difficulty: 'Medium',
        statement: `Given an array of N integers, print the second largest distinct value in it.

For example, in [5, 5, 3, 1] the largest distinct value is 5 and the second largest is 3.

Input
The first line contains the integer N.
The second line contains N space-separated integers.

Output
A single integer: the second largest distinct value.

Constraints
2 <= N <= 100000
-1000000000 <= each element <= 1000000000
The array is guaranteed to contain at least two distinct values.`,
        solutionCode: {
            cpp: `#include <iostream>
#include <set>

int main() {
    int n;
    std::cin >> n;
    std::set<long long> values;
    for (int i = 0; i < n; i++) {
        long long x;
        std::cin >> x;
        values.insert(x);
    }
    auto it = values.rbegin();
    ++it;
    std::cout << *it;
    return 0;
}`,
            py: `import sys
data = sys.stdin.read().split()
n = int(data[0])
values = sorted(set(int(x) for x in data[1:1 + n]))
print(values[-2])`,
            java: `import java.util.Scanner;
import java.util.TreeSet;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        TreeSet<Long> values = new TreeSet<>();
        for (int i = 0; i < n; i++) {
            values.add(sc.nextLong());
        }
        values.pollLast();
        System.out.println(values.last());
    }
}`,
        },
        samples: [['4\n5 5 3 1', '3'], ['2\n1 2', '1']],
        hidden: [['5\n10 20 30 40 50', '40'], ['3\n-1 -2 -3', '-2'], ['6\n7 7 7 7 7 1', '1']],
    },

    {
        name: 'Palindrome String',
        difficulty: 'Medium',
        statement: `A word is a palindrome if it reads the same forwards and backwards.

Given a single word S, print "Yes" if it is a palindrome and "No" otherwise. The comparison is case sensitive.

Input
A single line containing the word S. It contains no spaces.

Output
Exactly one word: Yes or No.

Constraints
1 <= length of S <= 1000`,
        solutionCode: {
            cpp: `#include <iostream>
#include <string>
#include <algorithm>

int main() {
    std::string s;
    std::cin >> s;
    std::string r = s;
    std::reverse(r.begin(), r.end());
    std::cout << (s == r ? "Yes" : "No");
    return 0;
}`,
            py: `s = input().strip()
print("Yes" if s == s[::-1] else "No")`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        String r = new StringBuilder(s).reverse().toString();
        System.out.println(s.equals(r) ? "Yes" : "No");
    }
}`,
        },
        samples: [['racecar', 'Yes'], ['hello', 'No']],
        hidden: [['a', 'Yes'], ['abba', 'Yes'], ['Racecar', 'No']],
    },

    {
        name: 'Count Primes Below N',
        difficulty: 'Hard',
        statement: `Given an integer N, count how many prime numbers are strictly less than N.

For example, for N = 10 the primes below it are 2, 3, 5 and 7, so the answer is 4.

Input
A single line containing one integer N.

Output
A single integer: the number of primes strictly less than N.

Constraints
0 <= N <= 1000000

A solution that tests each number separately may be too slow. Consider a sieve.`,
        solutionCode: {
            cpp: `#include <iostream>
#include <vector>

int main() {
    int n;
    std::cin >> n;
    if (n < 3) {
        std::cout << 0;
        return 0;
    }
    std::vector<bool> composite(n, false);
    int count = 0;
    for (int i = 2; i < n; i++) {
        if (!composite[i]) {
            count++;
            for (long long j = (long long)i * i; j < n; j += i) {
                composite[j] = true;
            }
        }
    }
    std::cout << count;
    return 0;
}`,
            py: `n = int(input())
if n < 3:
    print(0)
else:
    composite = bytearray(n)
    count = 0
    for i in range(2, n):
        if not composite[i]:
            count += 1
            # Slice assignment marks the multiples in C, which a Python-level
            # loop is too slow to do within the time limit at n = 1000000.
            composite[i * i::i] = b"\\x01" * len(range(i * i, n, i))
    print(count)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        if (n < 3) {
            System.out.println(0);
            return;
        }
        boolean[] composite = new boolean[n];
        int count = 0;
        for (int i = 2; i < n; i++) {
            if (!composite[i]) {
                count++;
                for (long j = (long) i * i; j < n; j += i) {
                    composite[(int) j] = true;
                }
            }
        }
        System.out.println(count);
    }
}`,
        },
        samples: [['10', '4'], ['2', '0']],
        hidden: [['0', '0'], ['3', '1'], ['1000000', '78498']],
    },

    {
        name: 'Longest Increasing Subsequence',
        difficulty: 'Hard',
        statement: `Given an array of N integers, find the length of its longest strictly increasing subsequence.

A subsequence is obtained by deleting zero or more elements without changing the order of the remaining ones. For [10, 9, 2, 5, 3, 7, 101, 18] one longest increasing subsequence is [2, 3, 7, 18], so the answer is 4.

Input
The first line contains the integer N.
The second line contains N space-separated integers.

Output
A single integer: the length of the longest strictly increasing subsequence.

Constraints
1 <= N <= 100000
-1000000000 <= each element <= 1000000000

An O(N^2) solution may be too slow for the largest cases.`,
        solutionCode: {
            cpp: `#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    int n;
    std::cin >> n;
    std::vector<long long> tails;
    for (int i = 0; i < n; i++) {
        long long x;
        std::cin >> x;
        auto it = std::lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) {
            tails.push_back(x);
        } else {
            *it = x;
        }
    }
    std::cout << tails.size();
    return 0;
}`,
            py: `import sys
from bisect import bisect_left

data = sys.stdin.read().split()
n = int(data[0])
tails = []
for value in data[1:1 + n]:
    x = int(value)
    i = bisect_left(tails, x)
    if i == len(tails):
        tails.append(x)
    else:
        tails[i] = x
print(len(tails))`,
            java: `import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.StreamTokenizer;
import java.util.ArrayList;
import java.util.Collections;

class Main {
    public static void main(String[] args) throws Exception {
        StreamTokenizer in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        in.nextToken();
        int n = (int) in.nval;
        ArrayList<Integer> tails = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            in.nextToken();
            int x = (int) in.nval;
            int pos = Collections.binarySearch(tails, x);
            if (pos < 0) {
                pos = -(pos + 1);
            }
            if (pos == tails.size()) {
                tails.add(x);
            } else {
                tails.set(pos, x);
            }
        }
        System.out.println(tails.size());
    }
}`,
        },
        samples: [['8\n10 9 2 5 3 7 101 18', '4'], ['1\n5', '1']],
        hidden: [['5\n1 2 3 4 5', '5'], ['5\n5 4 3 2 1', '1'], ['7\n2 2 2 2 2 2 2', '1']],
    },

    {
        name: 'Binary Search',
        difficulty: 'Hard',
        statement: `Given a sorted array of N distinct integers and a target value T, print the 0-based index of T in the array, or -1 if it is not present.

Input
The first line contains the integer N.
The second line contains N space-separated integers in strictly increasing order.
The third line contains the integer T.

Output
A single integer: the 0-based index of T, or -1 if T is not in the array.

Constraints
1 <= N <= 100000
-1000000000 <= each element, T <= 1000000000
All array elements are distinct and given in increasing order.`,
        solutionCode: {
            cpp: `#include <iostream>
#include <vector>

int main() {
    int n;
    std::cin >> n;
    std::vector<long long> a(n);
    for (int i = 0; i < n; i++) {
        std::cin >> a[i];
    }
    long long target;
    std::cin >> target;

    int lo = 0, hi = n - 1, answer = -1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) {
            answer = mid;
            break;
        }
        if (a[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    std::cout << answer;
    return 0;
}`,
            py: `import sys
data = sys.stdin.read().split()
n = int(data[0])
a = [int(x) for x in data[1:1 + n]]
target = int(data[1 + n])

lo, hi, answer = 0, n - 1, -1
while lo <= hi:
    mid = (lo + hi) // 2
    if a[mid] == target:
        answer = mid
        break
    if a[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print(answer)`,
            java: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long[] a = new long[n];
        for (int i = 0; i < n; i++) {
            a[i] = sc.nextLong();
        }
        long target = sc.nextLong();

        int lo = 0, hi = n - 1, answer = -1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) {
                answer = mid;
                break;
            }
            if (a[mid] < target) {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        System.out.println(answer);
    }
}`,
        },
        samples: [['5\n1 3 5 7 9\n5', '2'], ['5\n1 3 5 7 9\n4', '-1']],
        hidden: [['1\n42\n42', '0'], ['6\n-10 -5 0 5 10 15\n-10', '0'], ['6\n-10 -5 0 5 10 15\n15', '5']],
    },
];

const toTestCases = (problemId, pairs, isSample) =>
    pairs.map(([input, expectedOutput]) => ({ problem: problemId, input, expectedOutput, isSample }));

const seed = async () => {
    await mongoose.connect(MONGO_URI);
    console.log('Connected.\n');

    let created = 0;
    let skipped = 0;

    for (const entry of problems) {
        const existing = await Problem.findOne({ name: entry.name });
        if (existing) {
            console.log(`skip    ${entry.name} (already exists)`);
            skipped++;
            continue;
        }

        const problem = await Problem.create({
            name: entry.name,
            statement: entry.statement,
            difficulty: entry.difficulty,
            solutionCode: entry.solutionCode,
        });

        await TestCase.insertMany([
            ...toTestCases(problem._id, entry.samples, true),
            ...toTestCases(problem._id, entry.hidden, false),
        ]);

        console.log(`create  ${entry.name} (${entry.difficulty}, ${entry.samples.length} sample + ${entry.hidden.length} hidden)`);
        created++;
    }

    console.log(`\n${created} created, ${skipped} skipped, ${await Problem.countDocuments()} problems total.`);
    await mongoose.disconnect();
};

// Guarded so the problem set can be imported (by the verification script) without
// connecting to the database.
if (require.main === module) {
    seed().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = { problems };
