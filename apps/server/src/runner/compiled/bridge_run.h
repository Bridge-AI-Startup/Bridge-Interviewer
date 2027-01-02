// Runs the candidate's function against cases.json. The function's own parameter types decide
// how each JSON argument is read, and its return type how the answer is written.
#pragma once
#include <csignal>
#include <fcntl.h>
#include <fstream>
#include <pthread.h>
#include <sys/time.h>
#include <type_traits>
#include <unistd.h>

namespace bridge_ {

const int MAX_NODES = 200000;

struct Mismatch : std::runtime_error {
  using std::runtime_error::runtime_error;
};

// ---- JSON ----

struct J {
  enum Kind { Null, Bool, Int, Double, String, List } kind = Null;
  bool b = false;
  long long i = 0;
  double d = 0;
  std::string s;
  std::vector<J> a;
};

struct Reader {
  const std::string &s;
  size_t i = 0;
  explicit Reader(const std::string &text) : s(text) {}
  void space() {
    while (i < s.size() && isspace((unsigned char)s[i])) i++;
  }
  J value() {
    space();
    J out;
    char c = s[i];
    if (c == '[') {
      out.kind = J::List;
      i++;
      space();
      if (s[i] == ']') {
        i++;
        return out;
      }
      while (true) {
        out.a.push_back(value());
        space();
        if (s[i++] == ']') return out;
      }
    }
    if (c == '{') throw Mismatch("This problem's inputs can't be read in C++ here.");
    if (c == '"') {
      out.kind = J::String;
      i++;
      while (true) {
        char ch = s[i++];
        if (ch == '"') return out;
        if (ch != '\\') {
          out.s += ch;
          continue;
        }
        char e = s[i++];
        if (e == 'n') out.s += '\n';
        else if (e == 't') out.s += '\t';
        else if (e == 'r') out.s += '\r';
        else if (e == 'b') out.s += '\b';
        else if (e == 'f') out.s += '\f';
        else if (e == 'u') {
          unsigned code = (unsigned)std::stoul(s.substr(i, 4), nullptr, 16);
          i += 4;
          if (code < 0x80) out.s += (char)code;
          else if (code < 0x800) {
            out.s += (char)(0xC0 | (code >> 6));
            out.s += (char)(0x80 | (code & 0x3F));
          } else {
            out.s += (char)(0xE0 | (code >> 12));
            out.s += (char)(0x80 | ((code >> 6) & 0x3F));
            out.s += (char)(0x80 | (code & 0x3F));
          }
        } else out.s += e;
      }
    }
    if (s.compare(i, 4, "true") == 0) {
      i += 4;
      out.kind = J::Bool;
      out.b = true;
      return out;
    }
    if (s.compare(i, 5, "false") == 0) {
      i += 5;
      out.kind = J::Bool;
      return out;
    }
    if (s.compare(i, 4, "null") == 0) {
      i += 4;
      return out;
    }
    size_t start = i;
    while (i < s.size() && strchr("+-0123456789.eE", s[i])) i++;
    std::string number = s.substr(start, i - start);
    if (number.find_first_of(".eE") == std::string::npos) {
      try {
        out.i = std::stoll(number);
        out.d = (double)out.i;
        out.kind = J::Int;
        return out;
      } catch (...) {
      }
    }
    out.kind = J::Double;
    out.d = std::stod(number);
    return out;
  }
};

inline void quote(std::string &out, const std::string &text) {
  out += '"';
  for (unsigned char c : text) {
    if (c == '"' || c == '\\') {
      out += '\\';
      out += (char)c;
    } else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else if (c == '\t') out += "\\t";
    else if (c < 0x20) {
      char buf[8];
      snprintf(buf, sizeof buf, "\\u%04x", c);
      out += buf;
    } else out += (char)c;
  }
  out += '"';
}

inline const char *describe(const J &j) {
  switch (j.kind) {
    case J::Null: return "null";
    case J::Bool: return "true or false";
    case J::Int: return "a whole number";
    case J::Double: return "a decimal number";
    case J::String: return "text";
    default: return "a list";
  }
}

inline Mismatch wrong(const J &j, const char *type) {
  return Mismatch(std::string("The tests give ") + describe(j) + " here, which doesn't fit the type " + type);
}

// ---- JSON to and from C++ types ----

template <class T, class = void> struct Conv {
  static T from(const J &) {
    static_assert(sizeof(T) == 0, "The tests can't make a value of this parameter type. Use int, long long, double, bool, string, vector, TreeNode* or ListNode*.");
    return T();
  }
};

template <class T> struct Conv<T, std::enable_if_t<std::is_integral_v<T> && !std::is_same_v<T, bool> && !std::is_same_v<T, char>>> {
  static T from(const J &j) {
    if (j.kind != J::Int) throw wrong(j, "of this whole-number parameter");
    if (j.i < (long long)std::numeric_limits<T>::min() || (j.i > 0 && (unsigned long long)j.i > (unsigned long long)std::numeric_limits<T>::max()))
      throw Mismatch("The tests give " + std::to_string(j.i) + ", which is too large for this parameter. Use long long.");
    return (T)j.i;
  }
  static void to(std::string &out, const T &v) { out += std::to_string(v); }
};

template <class T> struct Conv<T, std::enable_if_t<std::is_floating_point_v<T>>> {
  static T from(const J &j) {
    if (j.kind != J::Int && j.kind != J::Double) throw wrong(j, "double");
    return (T)j.d;
  }
  static void to(std::string &out, const T &v) {
    if (std::isnan(v) || std::isinf(v)) throw Mismatch("Returned a value that isn't a number the tests can read (nan or inf)");
    char buf[40];
    snprintf(buf, sizeof buf, "%.17g", (double)v);
    out += buf;
  }
};

template <> struct Conv<bool> {
  static bool from(const J &j) {
    if (j.kind != J::Bool) throw wrong(j, "bool");
    return j.b;
  }
  static void to(std::string &out, bool v) { out += v ? "true" : "false"; }
};

template <> struct Conv<char> {
  static char from(const J &j) {
    if (j.kind != J::String || j.s.size() != 1) throw wrong(j, "char");
    return j.s[0];
  }
  static void to(std::string &out, char v) { quote(out, std::string(1, v)); }
};

template <> struct Conv<std::string> {
  static std::string from(const J &j) {
    if (j.kind != J::String) throw wrong(j, "string");
    return j.s;
  }
  static void to(std::string &out, const std::string &v) { quote(out, v); }
};

template <class T> struct Conv<std::vector<T>> {
  static std::vector<T> from(const J &j) {
    if (j.kind != J::List) throw wrong(j, "vector");
    std::vector<T> out;
    out.reserve(j.a.size());
    for (const J &item : j.a) out.push_back(Conv<T>::from(item));
    return out;
  }
  static void to(std::string &out, const std::vector<T> &v) {
    out += '[';
    bool first = true;
    for (const auto &item : v) {
      if (!first) out += ',';
      first = false;
      Conv<T>::to(out, item);
    }
    out += ']';
  }
};

// vector<bool> hands out proxies, not bools.
template <> struct Conv<std::vector<bool>> {
  static std::vector<bool> from(const J &j) {
    if (j.kind != J::List) throw wrong(j, "vector");
    std::vector<bool> out;
    for (const J &item : j.a) out.push_back(Conv<bool>::from(item));
    return out;
  }
  static void to(std::string &out, const std::vector<bool> &v) {
    out += '[';
    for (size_t i = 0; i < v.size(); i++) out += std::string(i ? "," : "") + (v[i] ? "true" : "false");
    out += ']';
  }
};

template <class A, class B> struct Conv<std::pair<A, B>> {
  static std::pair<A, B> from(const J &j) {
    if (j.kind != J::List || j.a.size() != 2) throw wrong(j, "pair");
    return {Conv<A>::from(j.a[0]), Conv<B>::from(j.a[1])};
  }
  static void to(std::string &out, const std::pair<A, B> &v) {
    out += '[';
    Conv<A>::to(out, v.first);
    out += ',';
    Conv<B>::to(out, v.second);
    out += ']';
  }
};

inline int nodeValue(const J &j) {
  if (j.kind != J::Int) throw Mismatch("This problem's nodes don't hold whole numbers, so it can't be solved in C++ here.");
  return (int)j.i;
}

template <> struct Conv<TreeNode *> {
  static TreeNode *from(const J &j) {
    if (j.kind == J::Null) return nullptr;
    if (j.kind != J::List) throw wrong(j, "TreeNode*");
    const auto &v = j.a;
    if (v.empty() || v[0].kind == J::Null) return nullptr;
    TreeNode *root = new TreeNode(nodeValue(v[0]));
    std::vector<TreeNode *> queue{root};
    for (size_t i = 1, at = 0; i < v.size() && at < queue.size(); at++) {
      if (v[i].kind != J::Null) queue.push_back(queue[at]->left = new TreeNode(nodeValue(v[i])));
      i++;
      if (i < v.size()) {
        if (v[i].kind != J::Null) queue.push_back(queue[at]->right = new TreeNode(nodeValue(v[i])));
        i++;
      }
    }
    return root;
  }
  static void to(std::string &out, TreeNode *root) {
    std::vector<TreeNode *> queue{root};
    std::vector<std::string> values;
    for (size_t at = 0; at < queue.size(); at++) {
      TreeNode *node = queue[at];
      if (!node) {
        values.push_back("null");
        continue;
      }
      values.push_back(std::to_string(node->val));
      queue.push_back(node->left);
      queue.push_back(node->right);
      if (at > (size_t)MAX_NODES) throw Mismatch("The tree you returned has a loop in it");
    }
    while (!values.empty() && values.back() == "null") values.pop_back();
    out += '[';
    for (size_t i = 0; i < values.size(); i++) out += (i ? "," : "") + values[i];
    out += ']';
  }
};

template <> struct Conv<ListNode *> {
  static ListNode *from(const J &j) {
    if (j.kind == J::Null) return nullptr;
    if (j.kind != J::List) throw wrong(j, "ListNode*");
    ListNode *head = nullptr;
    for (size_t i = j.a.size(); i-- > 0;) head = new ListNode(nodeValue(j.a[i]), head);
    return head;
  }
  static void to(std::string &out, ListNode *head) {
    out += '[';
    int n = 0;
    for (; head; head = head->next) {
      if (n++) out += ',';
      out += std::to_string(head->val);
      if (n > MAX_NODES) throw Mismatch("The list you returned has a loop in it");
    }
    out += ']';
  }
};

// ---- Calling the function ----

template <class... A, size_t... I> std::string argJson(std::tuple<A...> &values, size_t which, std::index_sequence<I...>) {
  std::string out = "null";
  auto one = [&](size_t index, auto &value) {
    if (index == which) {
      out.clear();
      Conv<std::decay_t<decltype(value)>>::to(out, value);
    }
  };
  (one(I, std::get<I>(values)), ...);
  return out;
}

template <class R, class... A> std::function<std::string(const std::vector<J> &)> caller(R (*fn)(A...), const char *name, size_t returnsArg) {
  return [=](const std::vector<J> &args) {
    if (args.size() != sizeof...(A)) throw Mismatch(std::string(name) + " takes " + std::to_string(sizeof...(A)) + " parameters, but the tests give " + std::to_string(args.size()));
    size_t at = 0;
    auto read = [&](auto make) {
      size_t index = at++;
      try {
        return make(args[index]);
      } catch (const Mismatch &m) {
        throw Mismatch("Parameter " + std::to_string(index + 1) + " of " + name + ": " + m.what());
      }
    };
    // Braces fix the order the arguments are read in.
    std::tuple<std::decay_t<A>...> values{read([](const J &j) { return Conv<std::decay_t<A>>::from(j); })...};
    if constexpr (std::is_void_v<R>) {
      std::apply(fn, values);
      return argJson(values, returnsArg, std::index_sequence_for<A...>{});
    } else {
      std::string out;
      Conv<std::decay_t<R>>::to(out, std::apply(fn, values));
      return out;
    }
  };
}

// ---- Running ----

static int realOut = 1;
static int capture = -1;
static std::string marker;
static std::string doneJson;
static size_t doneCount = 0;
static size_t totalCount = 0;
static int outputCap = 2000;

inline void put(const char *text) {
  size_t n = strlen(text);
  while (n > 0) {
    ssize_t w = ::write(realOut, text, n);
    if (w <= 0) return;
    text += w;
    n -= (size_t)w;
  }
}

// From a signal handler: say what happened to the case in progress, mark the rest as not run, and stop.
inline void stopEarly(const char *current) {
  put("\n");
  put(marker.c_str());
  put("{\"results\":[");
  put(doneJson.c_str());
  if (doneCount > 0) put(",");
  put(current);
  for (size_t i = doneCount + 1; i < totalCount; i++) put(",{\"status\":\"error\",\"error\":\"Not run: an earlier test stopped the program.\"}");
  put("]}\n");
  _exit(0);
}

inline void onSignal(int sig) {
  if (sig == SIGALRM) stopEarly("{\"status\":\"timeout\"}");
  if (sig == SIGSEGV || sig == SIGBUS) stopEarly("{\"status\":\"error\",\"error\":\"Segmentation fault: your code read or wrote memory it doesn't own (a bad index or pointer, or recursion that went too deep)\"}");
  if (sig == SIGFPE) stopEarly("{\"status\":\"error\",\"error\":\"Arithmetic error: division by zero\"}");
  stopEarly("{\"status\":\"error\",\"error\":\"Your program aborted. An index out of range, or an exception nothing caught, does this.\"}");
}

inline std::string takeOutput() {
  std::cout.flush();
  fflush(stdout);
  off_t size = lseek(capture, 0, SEEK_END);
  std::string text((size_t)std::min<off_t>(size, outputCap), '\0');
  if (!text.empty()) {
    ssize_t got = pread(capture, &text[0], text.size(), 0);
    text.resize(got > 0 ? (size_t)got : 0);
  }
  if (size > outputCap) text += "\n…output truncated";
  if (ftruncate(capture, 0) != 0) {
  }
  lseek(capture, 0, SEEK_SET);
  return text;
}

struct Job {
  std::function<std::string(const std::vector<J> &)> call;
  std::vector<J> cases;
  long limitMs;
};

inline void *work(void *raw) {
  Job &job = *(Job *)raw;
  // Its own stack for signals, so running out of stack can still be reported.
  stack_t alt{};
  alt.ss_size = 1 << 16;
  alt.ss_sp = malloc(alt.ss_size);
  sigaltstack(&alt, nullptr);
  for (const J &one : job.cases) {
    std::string entry;
    itimerval limit{};
    limit.it_value.tv_sec = job.limitMs / 1000;
    limit.it_value.tv_usec = (job.limitMs % 1000) * 1000;
    setitimer(ITIMER_REAL, &limit, nullptr);
    try {
      std::string value = job.call(one.a);
      entry = "{\"status\":\"ok\",\"value\":" + value;
    } catch (const Mismatch &m) {
      entry = "{\"status\":\"error\",\"error\":";
      quote(entry, m.what());
    } catch (const std::bad_alloc &) {
      entry = "{\"status\":\"error\",\"error\":\"Out of memory: your code asked for too much\"";
    } catch (const std::exception &e) {
      entry = "{\"status\":\"error\",\"error\":";
      quote(entry, std::string("Exception: ") + e.what());
    } catch (...) {
      entry = "{\"status\":\"error\",\"error\":\"Your code threw something that isn't a std::exception\"";
    }
    itimerval off{};
    setitimer(ITIMER_REAL, &off, nullptr);
    entry += ",\"stdout\":";
    quote(entry, takeOutput());
    entry += "}";
    if (doneCount > 0) doneJson += ",";
    doneJson += entry;
    doneCount++;
  }
  return nullptr;
}

template <class F> int run(int argc, char **argv, F fn, const char *name) {
  const char *env = getenv("RESULT_MARKER");
  marker = env ? env : "__RESULT__";
  unsetenv("RESULT_MARKER");
  size_t returnsArg = argc > 1 ? (size_t)atoi(argv[1]) : 0;
  long limitMs = argc > 2 ? atol(argv[2]) : 2000;
  outputCap = argc > 3 ? atoi(argv[3]) : 2000;

  std::ifstream file("cases.json");
  std::stringstream text;
  text << file.rdbuf();
  std::string source = text.str();
  Job job{caller(fn, name, returnsArg), Reader(source).value().a, limitMs};
  totalCount = job.cases.size();
  doneJson.reserve(1 << 20);

  fflush(stdout);
  realOut = dup(1);
  capture = open("stdout.txt", O_RDWR | O_CREAT | O_TRUNC, 0600);
  dup2(capture, 1);

  struct sigaction action {};
  action.sa_handler = onSignal;
  action.sa_flags = SA_ONSTACK;
  for (int sig : {SIGALRM, SIGSEGV, SIGBUS, SIGFPE, SIGABRT}) sigaction(sig, &action, nullptr);

  // Deep recursion is normal in interview code: give it room.
  pthread_attr_t attr;
  pthread_attr_init(&attr);
  pthread_attr_setstacksize(&attr, (size_t)512 << 20);
  pthread_t thread;
  pthread_create(&thread, &attr, work, &job);
  pthread_join(thread, nullptr);

  put("\n");
  put(marker.c_str());
  put("{\"results\":[");
  put(doneJson.c_str());
  put("]}\n");
  _exit(0);
}

}  // namespace bridge_
