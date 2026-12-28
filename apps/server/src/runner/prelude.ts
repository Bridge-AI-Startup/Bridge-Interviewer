/**
 * What drivers can use. A driver says how to call the candidate's code when it isn't one
 * function on plain values: it builds trees or lists, calls a class, or reads a changed input.
 *
 * Python: `drive(solution, args)`; the candidate's names are on `solution`, and what a program
 * printed while loading is `solution.printed`. JavaScript: `drive(args)`, which uses the
 * candidate's names directly. Both return JSON. Names in PROVIDES are given to the candidate.
 */
export const PYTHON_PRELUDE = String.raw`
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

PROVIDES = {"TreeNode": TreeNode, "ListNode": ListNode}
MAX_NODES = 300000

def to_tree(values, make=None):
    """Level order, null for a missing child, as in the statements."""
    make = make or TreeNode
    if not values or values[0] is None:
        return None
    root = make(values[0])
    queue, i, at = [root], 1, 0
    while i < len(values) and at < len(queue):
        node = queue[at]
        at += 1
        for side in ("left", "right"):
            if i < len(values):
                if values[i] is not None:
                    child = make(values[i])
                    setattr(node, side, child)
                    queue.append(child)
                i += 1
    return root

def from_tree(root):
    out, queue, at = [], [root], 0
    while at < len(queue):
        node = queue[at]
        at += 1
        if node is None:
            out.append(None)
            continue
        out.append(node.val)
        queue += [node.left, node.right]
        if at > MAX_NODES:
            raise ValueError("The tree you returned has a loop in it")
    while out and out[-1] is None:
        out.pop()
    return out

def find_node(root, val):
    stack = [root]
    while stack:
        node = stack.pop()
        if node:
            if node.val == val:
                return node
            stack += [node.right, node.left]
    return None

def to_list(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head

def from_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
        if len(out) > MAX_NODES:
            raise ValueError("The list you returned has a loop in it")
    return out
`;

export const NODE_PRELUDE = String.raw`
class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
}
class ListNode {
  constructor(val = 0, next = null) { this.val = val; this.next = next; }
}
const PROVIDES = { TreeNode, ListNode };
const MAX_NODES = 300000;

function toTree(values, make = (v) => new TreeNode(v)) {
  if (!values || values.length === 0 || values[0] === null) return null;
  const root = make(values[0]);
  const queue = [root];
  for (let i = 1, at = 0; i < values.length && at < queue.length; at++) {
    for (const side of ["left", "right"]) {
      if (i < values.length) {
        if (values[i] !== null) queue.push((queue[at][side] = make(values[i])));
        i++;
      }
    }
  }
  return root;
}

function fromTree(root) {
  const out = [];
  const queue = [root];
  for (let at = 0; at < queue.length; at++) {
    const node = queue[at];
    if (node === null || node === undefined) { out.push(null); continue; }
    out.push(node.val);
    queue.push(node.left, node.right);
    if (at > MAX_NODES) throw new Error("The tree you returned has a loop in it");
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

function findNode(root, val) {
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (!node) continue;
    if (node.val === val) return node;
    stack.push(node.right, node.left);
  }
  return null;
}

function toList(values) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) head = new ListNode(values[i], head);
  return head;
}

function fromList(head) {
  const out = [];
  for (; head !== null && head !== undefined; head = head.next) {
    out.push(head.val);
    if (out.length > MAX_NODES) throw new Error("The list you returned has a loop in it");
  }
  return out;
}
`;

/** Every SQL problem uses this. args is [setup]: SQL that makes the tables. The answer is the last result's rows. */
export const SQL_DRIVER = String.raw`
import datetime, decimal, psycopg2
connection = psycopg2.connect(host="/tmp", user="user", dbname="postgres")
connection.autocommit = True

def plain(value):
    if isinstance(value, decimal.Decimal):
        return float(value)
    if isinstance(value, (datetime.date, datetime.time)):
        return value.isoformat()
    return value

def drive(solution, args):
    with connection.cursor() as cursor:
        cursor.execute("SET statement_timeout = 1500; DROP SCHEMA public CASCADE; CREATE SCHEMA public")
        if args[0].strip():
            cursor.execute(args[0])
        cursor.execute(solution.source)
        if cursor.description is None:
            raise ValueError("Your code didn't return any rows. End it with a SELECT.")
        names = [column.name for column in cursor.description]
        return [dict(zip(names, map(plain, row))) for row in cursor.fetchall()]
`;
