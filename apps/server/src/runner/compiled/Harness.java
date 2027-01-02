import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.PrintStream;
import java.lang.reflect.Array;
import java.lang.reflect.Constructor;
import java.lang.reflect.GenericArrayType;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

/**
 * Runs the candidate's Java against cases.json. It finds their method by name, turns each
 * JSON argument into whatever type the method declares, and turns the result back into JSON.
 * Usage: java Harness <method> <returnsArg> <limitMs> <outputCap>
 */
public class Harness {
  static final int MAX_NODES = 200000;
  static final PrintStream REAL = System.out;
  static final List<String> done = new ArrayList<>();
  static volatile long startedAt = 0;
  static volatile boolean finished = false;
  static String marker;
  static int total;

  static class Mismatch extends RuntimeException {
    Mismatch(String message) {
      super(message);
    }
  }

  // ---- JSON ----

  static class Reader {
    final String s;
    int i = 0;

    Reader(String s) {
      this.s = s;
    }

    void space() {
      while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
    }

    Object value() {
      space();
      char c = s.charAt(i);
      if (c == '[') {
        i++;
        List<Object> out = new ArrayList<>();
        space();
        if (s.charAt(i) == ']') {
          i++;
          return out;
        }
        while (true) {
          out.add(value());
          space();
          if (s.charAt(i++) == ']') return out;
        }
      }
      if (c == '{') {
        i++;
        Map<String, Object> out = new LinkedHashMap<>();
        space();
        if (s.charAt(i) == '}') {
          i++;
          return out;
        }
        while (true) {
          space();
          String key = string();
          space();
          i++;
          out.put(key, value());
          space();
          if (s.charAt(i++) == '}') return out;
        }
      }
      if (c == '"') return string();
      if (s.startsWith("true", i)) {
        i += 4;
        return Boolean.TRUE;
      }
      if (s.startsWith("false", i)) {
        i += 5;
        return Boolean.FALSE;
      }
      if (s.startsWith("null", i)) {
        i += 4;
        return null;
      }
      int start = i;
      while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
      String number = s.substring(start, i);
      if (number.indexOf('.') < 0 && number.indexOf('e') < 0 && number.indexOf('E') < 0) {
        try {
          return Long.parseLong(number);
        } catch (NumberFormatException e) {
          return Double.parseDouble(number);
        }
      }
      return Double.parseDouble(number);
    }

    String string() {
      StringBuilder out = new StringBuilder();
      i++;
      while (true) {
        char c = s.charAt(i++);
        if (c == '"') return out.toString();
        if (c != '\\') {
          out.append(c);
          continue;
        }
        char e = s.charAt(i++);
        switch (e) {
          case 'n': out.append('\n'); break;
          case 't': out.append('\t'); break;
          case 'r': out.append('\r'); break;
          case 'b': out.append('\b'); break;
          case 'f': out.append('\f'); break;
          case 'u':
            out.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
            i += 4;
            break;
          default: out.append(e);
        }
      }
    }
  }

  static void quote(StringBuilder out, String text) {
    out.append('"');
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      if (c == '"' || c == '\\') out.append('\\').append(c);
      else if (c == '\n') out.append("\\n");
      else if (c == '\r') out.append("\\r");
      else if (c == '\t') out.append("\\t");
      else if (c < 0x20 || c == 0x2028 || c == 0x2029) out.append(String.format("\\u%04x", (int) c));
      else out.append(c);
    }
    out.append('"');
  }

  static String quoted(String text) {
    StringBuilder out = new StringBuilder();
    quote(out, text);
    return out.toString();
  }

  // ---- JSON to the declared parameter type ----

  static String describe(Object json) {
    if (json == null) return "null";
    if (json instanceof List) return "a list";
    if (json instanceof String) return "text";
    if (json instanceof Boolean) return "true or false";
    if (json instanceof Double) return "a decimal number";
    return "a whole number";
  }

  static Mismatch wrong(Object json, Type type) {
    return new Mismatch("The tests give " + describe(json) + " here, which doesn't fit the type " + type.getTypeName().replace("java.lang.", "").replace("java.util.", ""));
  }

  static Object convert(Object json, Type type) {
    if (type instanceof Class) {
      Class<?> c = (Class<?>) type;
      if (c == int.class || c == Integer.class) {
        if (!(json instanceof Long)) throw wrong(json, type);
        long v = (Long) json;
        if (v < Integer.MIN_VALUE || v > Integer.MAX_VALUE) throw new Mismatch("The tests give " + v + ", which is too large for an int. Use long.");
        return (int) v;
      }
      if (c == long.class || c == Long.class) {
        if (!(json instanceof Long)) throw wrong(json, type);
        return json;
      }
      if (c == double.class || c == Double.class) {
        if (!(json instanceof Number)) throw wrong(json, type);
        return ((Number) json).doubleValue();
      }
      if (c == float.class || c == Float.class) {
        if (!(json instanceof Number)) throw wrong(json, type);
        return ((Number) json).floatValue();
      }
      if (c == boolean.class || c == Boolean.class) {
        if (!(json instanceof Boolean)) throw wrong(json, type);
        return json;
      }
      if (c == String.class || c == CharSequence.class) {
        if (!(json instanceof String)) throw wrong(json, type);
        return json;
      }
      if (c == char.class || c == Character.class) {
        if (!(json instanceof String) || ((String) json).length() != 1) throw wrong(json, type);
        return ((String) json).charAt(0);
      }
      if (c == TreeNode.class) {
        if (json == null) return null;
        if (!(json instanceof List)) throw wrong(json, type);
        return toTree((List<?>) json);
      }
      if (c == ListNode.class) {
        if (json == null) return null;
        if (!(json instanceof List)) throw wrong(json, type);
        return toList((List<?>) json);
      }
      if (c.isArray()) {
        if (c == char[].class && json instanceof String) return ((String) json).toCharArray();
        if (!(json instanceof List)) throw wrong(json, type);
        List<?> list = (List<?>) json;
        Object out = Array.newInstance(c.getComponentType(), list.size());
        for (int i = 0; i < list.size(); i++) Array.set(out, i, convert(list.get(i), c.getComponentType()));
        return out;
      }
      if (Collection.class.isAssignableFrom(c) || c == Iterable.class) return collection(json, c, Object.class);
      if (c == Object.class) return json;
      throw new Mismatch("The tests can't make a value of type " + c.getSimpleName());
    }
    if (type instanceof GenericArrayType) {
      if (!(json instanceof List)) throw wrong(json, type);
      List<?> list = (List<?>) json;
      Type of = ((GenericArrayType) type).getGenericComponentType();
      Class<?> raw = of instanceof ParameterizedType ? (Class<?>) ((ParameterizedType) of).getRawType() : Object.class;
      Object out = Array.newInstance(raw, list.size());
      for (int i = 0; i < list.size(); i++) Array.set(out, i, convert(list.get(i), of));
      return out;
    }
    if (type instanceof ParameterizedType) {
      ParameterizedType p = (ParameterizedType) type;
      Class<?> raw = (Class<?>) p.getRawType();
      if (Collection.class.isAssignableFrom(raw) || raw == Iterable.class) return collection(json, raw, p.getActualTypeArguments()[0]);
    }
    throw new Mismatch("The tests can't make a value of type " + type.getTypeName());
  }

  static Object collection(Object json, Class<?> raw, Type of) {
    if (!(json instanceof List)) throw wrong(json, raw);
    Collection<Object> out;
    if (raw.isAssignableFrom(ArrayList.class)) out = new ArrayList<>();
    else if (raw.isAssignableFrom(java.util.LinkedList.class)) out = new java.util.LinkedList<>();
    else if (raw.isAssignableFrom(LinkedHashSet.class)) out = new LinkedHashSet<>();
    else if (raw.isAssignableFrom(ArrayDeque.class)) out = new ArrayDeque<>();
    else throw new Mismatch("The tests can't make a " + raw.getSimpleName() + ". Use List or an array.");
    for (Object item : (List<?>) json) out.add(convert(item, of));
    return out;
  }

  static int nodeValue(Object json) {
    if (!(json instanceof Long)) throw new Mismatch("This problem's nodes don't hold whole numbers, so it can't be solved in Java here.");
    return (int) (long) (Long) json;
  }

  static TreeNode toTree(List<?> values) {
    if (values.isEmpty() || values.get(0) == null) return null;
    TreeNode root = new TreeNode(nodeValue(values.get(0)));
    List<TreeNode> queue = new ArrayList<>();
    queue.add(root);
    for (int i = 1, at = 0; i < values.size() && at < queue.size(); at++) {
      TreeNode node = queue.get(at);
      if (values.get(i) != null) queue.add(node.left = new TreeNode(nodeValue(values.get(i))));
      i++;
      if (i < values.size()) {
        if (values.get(i) != null) queue.add(node.right = new TreeNode(nodeValue(values.get(i))));
        i++;
      }
    }
    return root;
  }

  static ListNode toList(List<?> values) {
    ListNode head = null;
    for (int i = values.size() - 1; i >= 0; i--) head = new ListNode(nodeValue(values.get(i)), head);
    return head;
  }

  // ---- The result back to JSON ----

  static void write(StringBuilder out, Object v, int depth) {
    if (depth > 64) throw new Mismatch("The value you returned is nested too deeply, or contains itself");
    if (v == null) {
      out.append("null");
    } else if (v instanceof Integer || v instanceof Long || v instanceof Short || v instanceof Byte || v instanceof java.math.BigInteger) {
      out.append(v);
    } else if (v instanceof Double || v instanceof Float) {
      double d = ((Number) v).doubleValue();
      if (Double.isNaN(d) || Double.isInfinite(d)) throw new Mismatch("Returned " + d + ", which isn't a number the tests can read");
      out.append(d);
    } else if (v instanceof Boolean) {
      out.append(v);
    } else if (v instanceof CharSequence || v instanceof Character) {
      quote(out, v.toString());
    } else if (v instanceof TreeNode) {
      List<TreeNode> queue = new ArrayList<>();
      queue.add((TreeNode) v);
      List<Object> values = new ArrayList<>();
      for (int at = 0; at < queue.size(); at++) {
        TreeNode node = queue.get(at);
        if (node == null) {
          values.add(null);
          continue;
        }
        values.add(node.val);
        queue.add(node.left);
        queue.add(node.right);
        if (at > MAX_NODES) throw new Mismatch("The tree you returned has a loop in it");
      }
      while (!values.isEmpty() && values.get(values.size() - 1) == null) values.remove(values.size() - 1);
      write(out, values, depth + 1);
    } else if (v instanceof ListNode) {
      List<Object> values = new ArrayList<>();
      for (ListNode node = (ListNode) v; node != null; node = node.next) {
        values.add(node.val);
        if (values.size() > MAX_NODES) throw new Mismatch("The list you returned has a loop in it");
      }
      write(out, values, depth + 1);
    } else if (v.getClass().isArray()) {
      out.append('[');
      int n = Array.getLength(v);
      for (int i = 0; i < n; i++) {
        if (i > 0) out.append(',');
        write(out, Array.get(v, i), depth + 1);
      }
      out.append(']');
    } else if (v instanceof Iterable) {
      out.append('[');
      boolean first = true;
      for (Object item : (Iterable<?>) v) {
        if (!first) out.append(',');
        first = false;
        write(out, item, depth + 1);
      }
      out.append(']');
    } else if (v instanceof Map) {
      out.append('{');
      boolean first = true;
      for (Map.Entry<?, ?> e : ((Map<?, ?>) v).entrySet()) {
        if (!first) out.append(',');
        first = false;
        quote(out, String.valueOf(e.getKey()));
        out.append(':');
        write(out, e.getValue(), depth + 1);
      }
      out.append('}');
    } else {
      throw new Mismatch("Returned a " + v.getClass().getSimpleName() + ", which the tests can't read");
    }
  }

  // ---- Printed output ----

  static class Captured extends ByteArrayOutputStream {
    final int cap;
    long size = 0;

    Captured(int cap) {
      this.cap = cap;
    }

    @Override
    public synchronized void write(int b) {
      if (size++ < cap) super.write(b);
    }

    @Override
    public synchronized void write(byte[] b, int off, int len) {
      long room = cap - size;
      if (room > 0) super.write(b, off, (int) Math.min(room, len));
      size += len;
    }

    synchronized String take() {
      String text = new String(toByteArray(), StandardCharsets.UTF_8) + (size > cap ? "\n…output truncated" : "");
      reset();
      size = 0;
      return text;
    }
  }

  // ---- Running ----

  static String shortError(Throwable error) {
    if (error instanceof Mismatch) return error.getMessage();
    if (error instanceof StackOverflowError) return "StackOverflowError: the recursion went too deep";
    if (error instanceof OutOfMemoryError) return "OutOfMemoryError: your code used too much memory";
    String where = "";
    for (StackTraceElement frame : error.getStackTrace()) {
      if ("Solution.java".equals(frame.getFileName()) && frame.getLineNumber() > 0) {
        where = " (line " + frame.getLineNumber() + ")";
        break;
      }
    }
    String message = error.getMessage();
    String text = error.getClass().getSimpleName() + (message == null ? "" : ": " + message) + where;
    return text.length() > 500 ? text.substring(0, 500) : text;
  }

  static synchronized void emit(String payload) {
    REAL.print("\n" + marker + payload + "\n");
    REAL.flush();
  }

  static String results(List<String> extra) {
    StringBuilder out = new StringBuilder("{\"results\":[");
    List<String> all = new ArrayList<>(done);
    all.addAll(extra);
    out.append(String.join(",", all));
    return out.append("]}").toString();
  }

  /** The case in progress ran out of time, or broke the runner: say so, mark the rest as not run, and stop. */
  static void stopEarly(String current) {
    synchronized (done) {
      List<String> extra = new ArrayList<>();
      extra.add(current);
      for (int i = done.size() + 1; i < total; i++) extra.add("{\"status\":\"error\",\"error\":\"Not run: an earlier test ran out of time.\"}");
      emit(results(extra));
    }
    Runtime.getRuntime().halt(0);
  }

  static Method find(String name, int argCount) throws Exception {
    List<String> names = new ArrayList<>();
    File[] files = new File("out").listFiles();
    if (files != null) for (File f : files) if (f.getName().endsWith(".class")) names.add(f.getName().substring(0, f.getName().length() - 6));
    names.removeIf((n) -> n.equals("Harness") || n.startsWith("Harness$") || n.equals("TreeNode") || n.equals("ListNode"));
    names.sort((a, b) -> a.equals("Solution") ? -1 : b.equals("Solution") ? 1 : a.compareTo(b));
    Method fallback = null;
    for (String className : names) {
      Class<?> c = Class.forName(className);
      for (Method m : c.getDeclaredMethods()) {
        if (!m.getName().equals(name) || m.isSynthetic()) continue;
        if (m.getParameterCount() == argCount) return m;
        fallback = m;
      }
    }
    return fallback;
  }

  public static void main(String[] argv) throws Exception {
    marker = System.getenv().getOrDefault("RESULT_MARKER", "__RESULT__");
    String name = argv[0];
    int returnsArg = Integer.parseInt(argv[1]);
    long limitMs = Long.parseLong(argv[2]);
    Captured captured = new Captured(Integer.parseInt(argv[3]));
    PrintStream shim = new PrintStream(captured, true, "UTF-8");
    System.setOut(shim);
    System.setErr(shim);

    List<?> cases = (List<?>) new Reader(new String(Files.readAllBytes(Paths.get("cases.json")), StandardCharsets.UTF_8)).value();
    total = cases.size();
    int argCount = cases.isEmpty() ? -1 : ((List<?>) cases.get(0)).size();
    Method method;
    try {
      method = find(name, argCount);
    } catch (Throwable error) {
      emit("{\"loadError\":" + quoted(shortError(error instanceof ExceptionInInitializerError && error.getCause() != null ? error.getCause() : error)) + "}");
      return;
    }
    if (method == null) {
      emit("{\"loadError\":" + quoted("Define a method named " + name + " in class Solution.") + "}");
      return;
    }
    method.setAccessible(true);
    final Method target = method;
    final Type[] types = method.getGenericParameterTypes();

    Thread worker = new Thread(null, () -> {
      for (Object one : cases) {
        List<?> args = (List<?>) one;
        String entry;
        startedAt = System.nanoTime();
        try {
          if (args.size() != types.length) throw new Mismatch(name + " takes " + types.length + " parameters, but the tests give " + args.size());
          Object[] values = new Object[types.length];
          for (int i = 0; i < types.length; i++) {
            try {
              values[i] = convert(args.get(i), types[i]);
            } catch (Mismatch m) {
              throw new Mismatch("Parameter " + (i + 1) + " of " + name + ": " + m.getMessage());
            }
          }
          Object self = null;
          if (!Modifier.isStatic(target.getModifiers())) {
            Constructor<?> make = target.getDeclaringClass().getDeclaredConstructor();
            make.setAccessible(true);
            self = make.newInstance();
          }
          Object result = target.invoke(self, values);
          Type returned = target.getGenericReturnType();
          if (returned == void.class) {
            result = values.length > returnsArg ? values[returnsArg] : null;
            returned = values.length > returnsArg ? types[returnsArg] : void.class;
          }
          StringBuilder json = new StringBuilder();
          // An empty tree or list is null in Java and [] to the tests.
          if (result == null && (returned == TreeNode.class || returned == ListNode.class)) json.append("[]");
          else write(json, result, 0);
          entry = "{\"status\":\"ok\",\"value\":" + json + ",\"stdout\":" + quoted(captured.take()) + "}";
        } catch (Throwable thrown) {
          Throwable error = thrown instanceof InvocationTargetException && thrown.getCause() != null ? thrown.getCause() : thrown;
          if (error instanceof NoSuchMethodException) error = new Mismatch("Class " + target.getDeclaringClass().getSimpleName() + " needs a constructor with no parameters");
          entry = "{\"status\":\"error\",\"error\":" + quoted(shortError(error)) + ",\"stdout\":" + quoted(captured.take()) + "}";
        }
        synchronized (done) {
          startedAt = 0;
          done.add(entry);
        }
      }
      finished = true;
    }, "solution", 1L << 29);
    worker.setDaemon(true);
    worker.start();

    while (!finished) {
      Thread.sleep(10);
      long started = startedAt;
      if (started != 0 && (System.nanoTime() - started) / 1_000_000 > limitMs) {
        stopEarly("{\"status\":\"timeout\",\"stdout\":" + quoted(captured.take()) + "}");
      }
    }
    emit(results(Arrays.asList()));
    Runtime.getRuntime().halt(0);
  }
}
