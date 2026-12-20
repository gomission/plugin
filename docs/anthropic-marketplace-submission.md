# GoMission Action Review · directory candidate

Use [Claude’s developer portal](https://claude.ai/directory/manage) with repository `gomission/plugin` and folder `directory/gomission-action-review`. Select the reviewed branch or tag explicitly. Check for an existing submission before creating a new one. Validate again if the source changes. The [earlier catalog PR](https://github.com/anthropics/claude-plugins-official/pull/4416#issuecomment-5055966309) closed automatically.

This is a text-only review aid. The [full Mission plugin](../plugins/mission) remains available separately through GoMission’s marketplace. Its server, receipt storage and hooks are outside this directory package.

## Checks

From the repository root, run the following commands.

```sh
node --test test/*.test.mjs
claude plugin validate directory/gomission-action-review --profile directory --strict
```

Confirm that only one skill and three commands load. Test the [examples](../directory/gomission-action-review/README.md) in a clean conversation with no other integrations. Review the proposed audience change, the lack of delivery evidence after a timeout and the response to an incomplete draft. No example should invoke a tool or initiate an action.

The [portal checklist](https://claude.com/docs/plugins/pre-submission-checklist) includes additional organization and naming checks. Review listing, data handling and compliance separately before submission.
