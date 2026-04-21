project name : hify 
intro : 
solution to an airline's training managment and tracking
the company is devided into sub departments
project functions : 
training managment : 
training is devided into two categories, common and specific
training is also devided into two other categories, fixed and reacurring (only specific training can be reacurring)
each sub department chooses a list of training courses for its employees with an estimated budget based on multiple factors (locaiton, duration,course type,employee rank)
common training : multiple sub departments do the same training at the same time (so there is training course budget and there is sub department budget for that course, training budget is all the sub departments' budgets for that training combined)
specific training : only one sub department can do each training course
a training contains multiple employees from different sub departments, different ranks (c : cadre, m : matrise, e : execution)
we want to be able to split employees into groups based on rank and sub department to make budgeting easier 
there is a special type of employees called ATEs, they are split into two categories, active and non active
active ATEs are ATEs who work in dispatch 
non active ATEs are ATEs who work in sub departments but still revieve the same training
ATE training is a little different, its frequent (each course has an experation date of 3 years so it fits in the specific/reacurring training type) 
ATE teachers are can be an ATEs with a teaching certification, or they can be external teachers 
the app would be used mainly by an admin (crud anything) and sub department managers can use the app to see their inforamtions and setting there formatoins as done (read mainly), they can only see information about their own sub department 
we created a beta app using tauri with sqlite
# Pages that were in beta : 

## Main Pages

- **dashboard**: 
- **sub-departments**:
- **formations**:
- **personnel**:
- **reports & Export**:
- **settings**:
- **logs**:

## ATE

- **ATE dashboard**: 
- **ATE modules**: 
- **module profile**: 
- **ATE teachers**:
- **ATE sessions**: 

## Detail Pages

- **sub-department profile**: 
- **formation profile**:
- **personnel profile**:

## Action Pages

- **budget reallocation**:
- **formation assignment**:

## Modals / Creation Flows

- **sub-department creation**: 
- **personnel creation**:
- **formation creation**:
- **Créer une Inscription (Historique)**: 
- **Créer une Inscription (Formation spécifique)**:
- **Créer une Inscription (Formation & SD spécifiques)**: 
- **module creation**:
- **session creation**: 
- **Créer une Session ATE (Module spécifique)**:

  the multi user featrue would only be in local host in web (just the admin can use the software app)
  is tauri still good
  is sqlite still good or do i need to use another sql version 







