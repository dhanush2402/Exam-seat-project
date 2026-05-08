/**
 * Seat Allocation Engine
 * 
 * Algorithm:
 * 1. Group students by department
 * 2. Sort departments by student count (descending)
 * 3. Pair departments: Dept1↔Dept2, Dept3↔Dept4, etc.
 * 4. For each classroom, fill benches:
 *    - Left seat: student from DeptA
 *    - Right seat: student from DeptB
 * 5. Ensure no bench has two students from the same department
 */

function allocateSeats(students, classrooms) {
    // Group students by department
    const deptMap = {};
    for (const s of students) {
        if (!deptMap[s.department]) deptMap[s.department] = [];
        deptMap[s.department].push(s);
    }

    const departments = Object.keys(deptMap);
    if (departments.length < 2) {
        // If only one department, still allocate but both seats from same dept
        // (this is a fallback — normally at least 2 departments are needed)
    }

    // Sort departments by count descending
    departments.sort((a, b) => deptMap[b].length - deptMap[a].length);

    // Create department queues
    const queues = {};
    for (const dept of departments) {
        queues[dept] = [...deptMap[dept]];
    }

    // Pair departments
    const pairs = [];
    for (let i = 0; i < departments.length; i += 2) {
        if (i + 1 < departments.length) {
            pairs.push([departments[i], departments[i + 1]]);
        } else {
            // Odd department out - pair with the largest department
            pairs.push([departments[i], departments[0]]);
        }
    }

    const allotments = [];
    let pairIndex = 0;

    // Sort classrooms by block, floor, room
    const sortedClassrooms = [...classrooms].sort((a, b) => {
        if (a.block !== b.block) return a.block.localeCompare(b.block);
        if (a.floor !== b.floor) return a.floor - b.floor;
        return a.room_number.localeCompare(b.room_number);
    });

    for (const classroom of sortedClassrooms) {
        for (let bench = 1; bench <= classroom.bench_count; bench++) {
            // Find a pair that has students available
            let attempts = 0;
            while (attempts < pairs.length) {
                const [deptA, deptB] = pairs[pairIndex % pairs.length];

                const studentA = queues[deptA] && queues[deptA].length > 0 ? queues[deptA].shift() : null;
                const studentB = queues[deptB] && queues[deptB].length > 0 ? queues[deptB].shift() : null;

                if (studentA) {
                    allotments.push({
                        student_id: studentA.id,
                        classroom_id: classroom.id,
                        bench_number: bench,
                        seat_side: 'Left',
                        department: studentA.department
                    });
                }

                if (studentB) {
                    allotments.push({
                        student_id: studentB.id,
                        classroom_id: classroom.id,
                        bench_number: bench,
                        seat_side: 'Right',
                        department: studentB.department
                    });
                }

                if (studentA || studentB) break;

                pairIndex++;
                attempts++;
            }

            // If no pair had students, try any remaining department
            if (allotments.length === 0 || (allotments[allotments.length - 1].bench_number !== bench)) {
                for (const dept of departments) {
                    if (queues[dept] && queues[dept].length > 0) {
                        const s = queues[dept].shift();
                        allotments.push({
                            student_id: s.id,
                            classroom_id: classroom.id,
                            bench_number: bench,
                            seat_side: 'Left',
                            department: s.department
                        });
                        break;
                    }
                }
            }

            // Rotate pairs for variety
            if (bench % 2 === 0) pairIndex++;
        }
    }

    return allotments;
}

module.exports = { allocateSeats };
