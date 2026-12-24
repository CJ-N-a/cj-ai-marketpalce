# Evals

One case for each agent and workflow skill of `sdd-engineering`. They call the model on your account, so CI does not run them. Run them from the repository root after changing an agent or skill:

```bash
claude plugin eval . --scaffold --trust-plugin --ablation none --allow-tools Write Edit "Bash(git *)" "Bash(npm test *)"
```

- The cases are here and not inside the plugin, because a case can load only plugins below the evaluated directory, and these cases need all four.
- `--scaffold` creates a small test project for each case. To run one case, add `--case <name>` before `--allow-tools`.
- Results go to `evals/results/`, which Git ignores.
