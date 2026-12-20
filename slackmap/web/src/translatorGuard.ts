// A browser translating the page replaces React's text nodes; React then removes or inserts around a node
// that has moved and throws, which blanks the page. The node is left where the translator put it instead.
// https://github.com/facebook/react/issues/11538
const removeChild = Node.prototype.removeChild;
Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
  if (child.parentNode !== this) {
    console.error('removeChild skipped: the node was moved, likely by a page translator');
    return child;
  }
  return removeChild.call(this, child) as T;
};

const insertBefore = Node.prototype.insertBefore;
Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, child: Node | null): T {
  if (child && child.parentNode !== this) {
    console.error('insertBefore skipped: the node was moved, likely by a page translator');
    return node;
  }
  return insertBefore.call(this, node, child) as T;
};
